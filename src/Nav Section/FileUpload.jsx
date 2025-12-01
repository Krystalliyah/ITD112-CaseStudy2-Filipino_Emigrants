import React, { useState, useEffect } from 'react';
import { Upload, CheckCircle, XCircle, Loader2, FileSpreadsheet, AlertCircle, Trash2, Database, History, AlertTriangle } from 'lucide-react';
import { uploadMultipleCSVs, getUploadedFiles, deleteDatasetByType } from '../services/emigrantsService';

const DATASET_TYPES = [
  'Age', 'Sex', 'AllCountries', 'MajorCountry', 
  'Occupation', 'CivilStatus', 'Education', 'PlaceOfOrigin'
];

// Map abbreviated types from Firestore to full names
const TYPE_MAP = {
  'Occu': 'Occupation',
  'Educ': 'Education',
  'Age': 'Age',
  'Sex': 'Sex',
  'AllCountries': 'AllCountries',
  'MajorCountry': 'MajorCountry',
  'CivilStatus': 'CivilStatus',
  'PlaceOfOrigin': 'PlaceOfOrigin'
};

export default function FileUpload() {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [results, setResults] = useState([]);
  const [overallProgress, setOverallProgress] = useState(0);
  const [error, setError] = useState(null);
  
  const [uploadedHistory, setUploadedHistory] = useState([]);
  const [currentDatasets, setCurrentDatasets] = useState({});
  const [showHistory, setShowHistory] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [conflictWarning, setConflictWarning] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const files = await getUploadedFiles();
      console.log('📁 All uploaded files:', files);
      setUploadedHistory(files);
      
      // Group by type to get latest upload for each
      const datasets = {};
      files.forEach(file => {
        // Map abbreviated type to full name
        const fullType = TYPE_MAP[file.type] || file.type;
        console.log(`Processing: "${file.fileName}" | Type: "${file.type}" → Mapped: "${fullType}"`);
        
        if (!datasets[fullType] || new Date(file.uploadedAt.toDate()) > new Date(datasets[fullType].uploadedAt.toDate())) {
          datasets[fullType] = file;
        }
      });
      console.log('📊 Final datasets:', datasets);
      console.log('🔢 Keys:', Object.keys(datasets));
      setCurrentDatasets(datasets);
    } catch (err) {
      console.error('Error loading data:', err);
    }
  };

  const detectFileType = (filename) => {
    const name = filename.toUpperCase();
    for (const type of DATASET_TYPES) {
      if (name.includes(type.toUpperCase())) {
        return type;
      }
    }
    // Check for short versions and return the FULL name
    if (name.includes('OCCU')) return 'Occupation';
    if (name.includes('EDUC')) return 'Education';
    return null;
  };

  const handleFileChange = (e) => {
    try {
      const selectedFiles = Array.from(e.target.files);
      setFiles(selectedFiles);
      setResults([]);
      setUploadProgress({});
      setError(null);
      
      // Check for conflicts
      const conflicts = selectedFiles
        .map(file => detectFileType(file.name))
        .filter(type => type && currentDatasets[type]);
      
      setConflictWarning([...new Set(conflicts)]);
    } catch (err) {
      setError('Error selecting files: ' + err.message);
    }
  };

  const handleRemoveFile = (index) => {
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
    if (newFiles.length === 0) {
      setConflictWarning([]);
    } else {
      const conflicts = newFiles
        .map(file => detectFileType(file.name))
        .filter(type => type && currentDatasets[type]);
      setConflictWarning([...new Set(conflicts)]);
    }
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    // Block upload if there are conflicts
    if (conflictWarning.length > 0) {
      setError('Cannot upload: Datasets already exist. Please delete existing datasets first or remove conflicting files.');
      return;
    }

    setUploading(true);
    setResults([]);
    setError(null);
    setOverallProgress(0);

    try {
      const uploadResults = await uploadMultipleCSVs(
        files,
        (filename, progress) => {
          setUploadProgress(prev => ({
            ...prev,
            [filename]: progress
          }));
        },
        (overall) => {
          setOverallProgress(overall);
        }
      );

      setResults(uploadResults);
      await loadData();
      setConflictWarning([]);
      
      const allFailed = uploadResults.every(r => !r.success);
      if (allFailed) {
        setError('All uploads failed. Please check your CSV file format.');
      }
    } catch (err) {
      console.error('Upload error:', err);
      setError('Upload failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (type) => {
    setDeleting(type);
    try {
      await deleteDatasetByType(type);
      await loadData();
      setDeleteConfirm(null);
    } catch (err) {
      setError('Failed to delete dataset: ' + err.message);
    } finally {
      setDeleting(null);
    }
  };

  const uploadedCount = Object.keys(currentDatasets).length;
  const successCount = results.filter(r => r.success).length;
  const failCount = results.filter(r => !r.success).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-amber-50 to-orange-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-yellow-400 rounded-full mb-4">
            <FileSpreadsheet className="w-8 h-8 text-yellow-900" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Emigrant Data Uploader
          </h1>
          <p className="text-gray-600">
            Manage your emigrant database files
          </p>
        </div>

        {/* Current Dataset Status */}
        <div className="bg-white rounded-2xl shadow-lg border-2 border-yellow-200 p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Database className="w-6 h-6 text-yellow-600" />
              Current Database Status
            </h2>
            <div className="bg-yellow-100 px-4 py-2 rounded-lg">
              <span className="text-2xl font-bold text-yellow-900">{uploadedCount}/8</span>
              <span className="text-sm text-yellow-700 ml-2">Datasets</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DATASET_TYPES.map(type => {
              const dataset = currentDatasets[type];
              const isDeleting = deleting === type;
              
              return (
                <div
                  key={type}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    dataset
                      ? 'bg-green-50 border-green-300'
                      : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        {dataset ? (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        ) : (
                          <XCircle className="w-5 h-5 text-gray-400" />
                        )}
                        <span className="font-bold text-gray-900">{type}</span>
                      </div>
                      {dataset ? (
                        <div className="text-xs text-gray-600 ml-7">
                          <p>{dataset.recordsUploaded?.toLocaleString()} records</p>
                          <p className="text-gray-500">
                            {dataset.uploadedAt?.toDate?.()?.toLocaleDateString()}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-gray-500 ml-7">Not uploaded</p>
                      )}
                    </div>
                    
                    {dataset && (
                      <div>
                        {deleteConfirm === type ? (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleDelete(type)}
                              disabled={isDeleting}
                              className="bg-red-600 text-white px-3 py-1 rounded text-xs font-medium hover:bg-red-700 disabled:opacity-50"
                            >
                              {isDeleting ? 'Deleting...' : 'Confirm'}
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(null)}
                              disabled={isDeleting}
                              className="bg-gray-300 text-gray-700 px-3 py-1 rounded text-xs font-medium hover:bg-gray-400"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeleteConfirm(type)}
                            className="text-red-600 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete dataset"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Upload Section */}
        <div className="bg-white rounded-2xl shadow-lg border-2 border-yellow-200 p-8">
          <h2 className="text-2xl font-bold mb-6 text-gray-800 flex items-center gap-2">
            <Upload className="w-6 h-6 text-yellow-600" />
            Upload New Files
          </h2>
          
          {/* Error Alert */}
          {error && (
            <div className="mb-6 bg-red-50 border-2 border-red-200 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-red-900">Upload Error</p>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            </div>
          )}

          {/* Conflict Warning */}
          {conflictWarning.length > 0 && (
            <div className="mb-6 bg-red-50 border-2 border-red-300 rounded-xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-red-900">Upload Blocked</p>
                <p className="text-sm text-red-800 mt-1">
                  The following datasets already exist: <strong>{conflictWarning.join(', ')}</strong>
                </p>
                <p className="text-xs text-red-700 mt-2">
                  Please delete existing datasets first or remove these files from your selection.
                </p>
              </div>
            </div>
          )}

          {/* File Input */}
          <div className="mb-6">
            <label className="block mb-3 text-sm font-semibold text-gray-700">
              Choose Files
            </label>
            <div className="relative">
              <input
                type="file"
                accept=".csv,.xlsx"
                multiple
                onChange={handleFileChange}
                disabled={uploading}
                className="block w-full text-sm text-gray-600 file:mr-4 file:py-3 file:px-6 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-yellow-100 file:text-yellow-900 hover:file:bg-yellow-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer border-2 border-dashed border-yellow-300 rounded-xl p-4 bg-yellow-50 hover:bg-yellow-100 transition-colors"
              />
            </div>
            <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <p className="text-xs font-medium text-yellow-900 mb-1">Supported Files:</p>
              <p className="text-xs text-yellow-800">
                Age, Sex, AllCountries, MajorCountry, Occupation, CivilStatus, Education, PlaceOfOrigin
              </p>
            </div>
          </div>

          {/* Selected Files List */}
          {files.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-gray-700">
                  Selected Files ({files.length})
                </p>
                {!uploading && (
                  <button
                    onClick={() => { setFiles([]); setConflictWarning([]); }}
                    className="text-xs text-red-600 hover:text-red-700 font-medium"
                  >
                    Clear All
                  </button>
                )}
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {files.map((file, index) => {
                  const fileType = detectFileType(file.name);
                  const willBlock = fileType && currentDatasets[fileType];
                  
                  return (
                    <div key={index} className={`flex items-center justify-between p-4 rounded-xl border ${
                      willBlock 
                        ? 'bg-red-50 border-red-300' 
                        : 'bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-200'
                    }`}>
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <FileSpreadsheet className={`w-5 h-5 flex-shrink-0 ${
                          willBlock ? 'text-red-600' : 'text-yellow-600'
                        }`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-700 truncate font-medium">
                              {file.name}
                            </span>
                            {willBlock && (
                              <span className="text-xs bg-red-200 text-red-900 px-2 py-0.5 rounded font-medium flex-shrink-0">
                                BLOCKED
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-gray-500">
                            ({(file.size / 1024).toFixed(1)} KB)
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3 ml-4">
                        {uploadProgress[file.name] !== undefined && (
                          <div className="flex items-center gap-2">
                            <div className="w-32 bg-yellow-200 rounded-full h-2">
                              <div
                                className="bg-yellow-600 h-2 rounded-full transition-all duration-300"
                                style={{ width: `${uploadProgress[file.name]}%` }}
                              />
                            </div>
                            <span className="text-xs text-gray-600 w-12 font-medium">
                              {Math.round(uploadProgress[file.name])}%
                            </span>
                          </div>
                        )}
                        
                        {results.find(r => r.file === file.name) ? (
                          <div className="w-6">
                            {results.find(r => r.file === file.name).success ? (
                              <CheckCircle className="w-5 h-5 text-green-600" />
                            ) : (
                              <XCircle className="w-5 h-5 text-red-600" />
                            )}
                          </div>
                        ) : !uploading && (
                          <button
                            onClick={() => handleRemoveFile(index)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <XCircle className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Overall Progress */}
          {uploading && (
            <div className="mb-6 bg-gradient-to-r from-yellow-50 to-amber-50 border-2 border-yellow-300 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <Loader2 className="w-6 h-6 text-yellow-600 animate-spin" />
                <div className="flex-1">
                  <p className="font-semibold text-yellow-900">
                    Uploading Files...
                  </p>
                  <p className="text-sm text-yellow-700">
                    {Math.round(overallProgress)}% complete
                  </p>
                </div>
              </div>
              <div className="w-full bg-yellow-200 rounded-full h-3">
                <div
                  className="bg-gradient-to-r from-yellow-500 to-amber-500 h-3 rounded-full transition-all duration-300 shadow-sm"
                  style={{ width: `${overallProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Upload Button */}
          <button
            onClick={handleUpload}
            disabled={files.length === 0 || uploading || conflictWarning.length > 0}
            className="w-full bg-gradient-to-r from-yellow-400 to-amber-500 text-gray-900 py-4 px-6 rounded-xl hover:from-yellow-500 hover:to-amber-600 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-3 font-bold text-lg shadow-lg hover:shadow-xl transition-all transform hover:scale-[1.02] disabled:transform-none"
          >
            {uploading ? (
              <>
                <Loader2 className="w-6 h-6 animate-spin" />
                Uploading Files...
              </>
            ) : (
              <>
                <Upload className="w-6 h-6" />
                {conflictWarning.length > 0 ? 'Upload Blocked - Delete Existing First' : 'Upload to Database'}
              </>
            )}
          </button>
        </div>

        {/* Results Section */}
        {results.length > 0 && (
          <div className="bg-white rounded-2xl shadow-lg border-2 border-yellow-200 p-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gray-800">Upload Results</h3>
              <div className="flex gap-4 text-sm font-medium">
                {successCount > 0 && (
                  <span className="text-green-600 flex items-center gap-1">
                    <CheckCircle className="w-4 h-4" />
                    {successCount} Succeeded
                  </span>
                )}
                {failCount > 0 && (
                  <span className="text-red-600 flex items-center gap-1">
                    <XCircle className="w-4 h-4" />
                    {failCount} Failed
                  </span>
                )}
              </div>
            </div>
            
            <div className="space-y-3">
              {results.map((result, index) => (
                <div
                  key={index}
                  className={`p-5 rounded-xl border-2 ${
                    result.success
                      ? 'bg-green-50 border-green-200'
                      : 'bg-red-50 border-red-200'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="mt-1">
                      {result.success ? (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-600" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-gray-900 mb-1">{result.file}</p>
                      {result.success ? (
                        <div className="text-sm text-gray-700 space-y-1">
                          <p>✓ Type: <span className="font-medium">{result.type}</span></p>
                          <p>✓ Collection: <span className="font-medium">{result.collection}</span></p>
                          <p>✓ Records uploaded: <span className="font-medium">{result.recordsUploaded.toLocaleString()}</span></p>
                        </div>
                      ) : (
                        <p className="text-sm text-red-700 font-medium">{result.error}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Upload History Toggle */}
        <button
          onClick={() => setShowHistory(!showHistory)}
          className="w-full bg-white border-2 border-yellow-300 text-gray-800 py-3 px-6 rounded-xl hover:bg-yellow-50 font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          <History className="w-5 h-5" />
          {showHistory ? 'Hide' : 'View'} Upload History ({uploadedHistory.length} uploads)
        </button>

        {/* Upload History Table */}
        {showHistory && uploadedHistory.length > 0 && (
          <div className="bg-white rounded-2xl shadow-lg border-2 border-yellow-200 p-8">
            <h3 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <History className="w-6 h-6 text-yellow-600" />
              Upload History
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-yellow-100 border-b-2 border-yellow-300">
                    <th className="px-4 py-3 text-left text-sm font-bold text-gray-800">File Name</th>
                    <th className="px-4 py-3 text-left text-sm font-bold text-gray-800">Type</th>
                    <th className="px-4 py-3 text-left text-sm font-bold text-gray-800">Records</th>
                    <th className="px-4 py-3 text-left text-sm font-bold text-gray-800">Date Uploaded</th>
                  </tr>
                </thead>
                <tbody>
                  {uploadedHistory.map((file, index) => (
                    <tr key={file.id} className={index % 2 === 0 ? 'bg-yellow-50' : 'bg-white'}>
                      <td className="px-4 py-3 text-sm text-gray-700">{file.fileName}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        <span className="bg-yellow-200 px-2 py-1 rounded text-xs font-medium">
                          {file.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {file.recordsUploaded?.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {file.uploadedAt?.toDate?.()?.toLocaleDateString() || 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}