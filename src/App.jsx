import React, { useState, useEffect } from 'react';
import { ArrowUpRight, Database, X,BarChart3, Upload, LayoutDashboard, Menu, User, Globe, CheckCircle, XCircle, TrendingUp, FileSpreadsheet, Eye, Calendar, LogOut } from 'lucide-react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './firebase';
import Login from './Login';
import FileUpload from './Nav Section/FileUpload';
import DataAnalytics from './Nav Section/DataAnalytics';
import Profile from './Nav Section/Profile'; 
import { getUploadedFiles, getDatasetPreview } from './services/emigrantsService';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check authentication state on mount
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      // Clear any local storage if needed
      localStorage.removeItem("token");
    } catch (error) {
      console.error('Logout error:', error);
      alert('Error logging out. Please try again.');
    }
  };

  const handleLoginSuccess = (loggedInUser) => {
    setUser(loggedInUser);
  };

  const renderContent = () => {
    switch(activeTab) {
      case 'dashboard':
        return <Dashboard onNavigate={setActiveTab} />;
      case 'files':
        return <FileUpload />;
      case 'analytics':
        return <DataAnalytics />;
      case 'profile':
        return <Profile user={user} />;
      default:
        return <Dashboard onNavigate={setActiveTab} />;
    }
  };

  // Show loading spinner while checking auth
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-amber-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  // Show login page if not authenticated
  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  // Show main app if authenticated
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header
        className="bg-gradient-to-r from-yellow-50 to-yellow-100 shadow-lg sticky top-0 z-50"
        style={{
          boxShadow: "0 4px 20px rgba(211, 188, 11, 0.5)",
        }}
      >
        <div className="px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-2">
          <div className="flex items-center justify-center gap-3 sm:gap-4 min-w-0 flex-1">
            {/* Logo */}
            <img
              src="/ph-logo.png"
              alt="Logo"
              className="w-14 h-14 sm:w-16 sm:h-16 object-contain flex-shrink-0"
            />

            {/* Title & Source */}
            <div className="flex flex-col items-center text-center">
              <h1 className="text-sm sm:text-base md:text-lg font-bold text-gray-800">
                Commission of Filipino Overseas: Statistical Profile Of Registered Filipino Emigrants
              </h1>
              <h3 className="text-gray-600 text-xs sm:text-sm hidden md:block">
                Source:{" "}
                <a
                  href="https://data.gov.ph/index/public/dataset/commission-of-filipino-overseas:-statistical-profile-of-registered-filipino-emigrants-%5B1981-2020%5D/q8o5akrp-ers2-7hag-m3ds-h7eki6wqhqs9"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-yellow-700 hover:text-yellow-800 hover:underline transition-colors"
                >
                  Statistical Profile of Registered Filipino Emigrants (1981–2020)
                </a>
              </h3>
            </div>

            <img
              src="/ODP-logo.png"
              alt="Logo"
              className="w-14 h-14 sm:w-16 sm:h-16 object-contain flex-shrink-0"
            />
          </div>
        </div>
      </header>

      <div className="flex">
            {/* Sidebar */}
            <aside 
              className={`${
                isSidebarOpen ? 'w-64' : 'w-16'
              } fixed lg:static transition-all duration-300 ease-in-out z-40 h-[calc(100vh-73px)] bg-gradient-to-b from-yellow-400 to-yellow-500 shadow-xl overflow-hidden flex flex-col`}
              style={{
                borderTopRightRadius: isSidebarOpen ? '2rem' : '1.5rem',
                borderBottomRightRadius: isSidebarOpen ? '2rem' : '1.5rem'
              }}
            >
              {/* Toggle Button */}
              <div className="p-2 border-b border-yellow-600">
                <button
                  onClick={toggleSidebar}
                  className={`w-full flex items-center ${isSidebarOpen ? 'gap-3 px-4' : 'justify-center'} py-3 rounded-xl transition-all text-yellow-900 hover:bg-yellow-300`}
                  title="Toggle Sidebar"
                >
                  {isSidebarOpen ? <Menu size={20} /> : <Menu size={24} />}
                  {isSidebarOpen && <span className="font-medium"></span>}
                </button>
              </div>

              {/* Main Navigation - grows to fill space */}
              <nav className="p-2 space-y-2 flex-1 overflow-y-auto">
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className={`w-full flex items-center ${isSidebarOpen ? 'gap-3 px-4' : 'justify-center'} py-3 rounded-xl transition-all ${
                    activeTab === 'dashboard'
                      ? 'bg-white text-yellow-700 shadow-md'
                      : 'text-yellow-900 hover:bg-yellow-300'
                  }`}
                  title="Dashboard"
                >
                  <LayoutDashboard size={isSidebarOpen ? 20 : 24} />
                  {isSidebarOpen && <span className="font-medium">Dashboard</span>}
                </button>

                <button
                  onClick={() => setActiveTab('profile')}
                  className={`w-full flex items-center ${isSidebarOpen ? 'gap-3 px-4' : 'justify-center'} py-3 rounded-xl transition-all ${
                    activeTab === 'profile'
                      ? 'bg-white text-yellow-700 shadow-md'
                      : 'text-yellow-900 hover:bg-yellow-300'
                  }`}
                  title="Profile"
                >
                  <User size={isSidebarOpen ? 20 : 24} />
                  {isSidebarOpen && <span className="font-medium">Profile</span>}
                </button>

                <button
                  onClick={() => setActiveTab('files')}
                  className={`w-full flex items-center ${isSidebarOpen ? 'gap-3 px-4' : 'justify-center'} py-3 rounded-xl transition-all ${
                    activeTab === 'files'
                      ? 'bg-white text-yellow-700 shadow-md'
                      : 'text-yellow-900 hover:bg-yellow-300'
                  }`}
                  title="Files Uploaded"
                >
                  <Upload size={isSidebarOpen ? 20 : 24} />
                  {isSidebarOpen && <span className="font-medium">Files Uploaded</span>}
                </button>

                <button
                  onClick={() => setActiveTab('analytics')}
                  className={`w-full flex items-center ${isSidebarOpen ? 'gap-3 px-4' : 'justify-center'} py-3 rounded-xl transition-all ${
                    activeTab === 'analytics'
                      ? 'bg-white text-yellow-700 shadow-md'
                      : 'text-yellow-900 hover:bg-yellow-300'
                  }`}
                  title="Data Analytics"
                >
                  <BarChart3 size={isSidebarOpen ? 20 : 24} />
                  {isSidebarOpen && <span className="font-medium">Data Analytics</span>}
                </button>
              </nav>

              {/* Logout Button - stays at bottom */}
              <div className="p-2 border-t border-yellow-300 mt-auto">
                <button
                  onClick={handleLogout}
                  className={`w-full flex items-center ${
                    isSidebarOpen ? 'gap-3 px-4' : 'justify-center'
                  } py-3 rounded-xl transition-all text-yellow-900 hover:bg-yellow-300`}
                  title="Logout"
                >
                  <LogOut size={isSidebarOpen ? 20 : 24} />
                  {isSidebarOpen && <span className="font-medium">Logout</span>}
                </button>
              </div>
            </aside>

            {/* Overlay for mobile */}
            {isSidebarOpen && (
              <div 
                className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
                onClick={() => setIsSidebarOpen(false)}
              />
            )}

            {/* Main Content */}
            <main className={`flex-1 p-6 lg:p-8 transition-all duration-300 ${isSidebarOpen ? 'lg:ml-0' : 'lg:ml-0'}`}>
              {renderContent()}
            </main>
          </div>
    </div>
  );
}


function Dashboard({ onNavigate }) {
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewData, setPreviewData] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    loadFiles();
  }, []);

  const loadFiles = async () => {
    try {
      const files = await getUploadedFiles();
      setUploadedFiles(files);
    } catch (err) {
      console.error('Error loading files:', err);
    } finally {
      setLoading(false);
    }
  };

  const datasets = [
    { name: 'Age', type: 'Age' },
    { name: 'Sex', type: 'Sex' },
    { name: 'Civil Status', type: 'CivilStatus' },
    { name: 'Education', type: 'Education' },
    { name: 'Occupation', type: 'Occupation' },
    { name: 'Major Country', type: 'MajorCountry' },
    { name: 'All Countries', type: 'AllCountries' },
    { name: 'Place of Origin', type: 'PlaceOfOrigin' }
  ];

  const getDatasetStatus = (type) => {
    let file = uploadedFiles.find(f => f.type === type);
    
    if (!file) {
      file = uploadedFiles.find(f => 
        f.type?.toLowerCase() === type.toLowerCase()
      );
    }
    
    if (!file) {
      file = uploadedFiles.find(f => 
        f.type?.toLowerCase().includes(type.toLowerCase()) ||
        type.toLowerCase().includes(f.type?.toLowerCase())
      );
    }
    
    if (!file) {
      return null;
    }
    
    return {
      uploaded: true,
      fileName: file.fileName,
      records: file.recordsUploaded,
      date: file.uploadedAt?.toDate?.(),
      yearRange: '1988–2020',
      fileId: file.id,
      collectionName: file.collectionName,
      actualType: file.type
    };
  };

  const handleView = async (type, collectionName) => {
    try {
      console.log('Looking for file with collectionName:', collectionName);
      console.log('Available files:', uploadedFiles);
      
      const file = uploadedFiles.find(f => f.collectionName === collectionName);
      
      console.log('Found file:', file);
      
      if (!file) {
        alert('File record not found. Please try refreshing the page.');
        return;
      }
      
      if (!file.csvPreview) {
        console.error('No csvPreview in file:', file);
        alert('CSV preview not available. Please re-upload the file.');
        return;
      }
      
      const { headers, rows } = file.csvPreview;
      
      console.log('Preview data:', { headers, rowCount: rows.length });
      
      setPreviewData({ 
        type, 
        data: rows, 
        columns: headers,
        totalRows: rows.length
      });
      setShowPreview(true);
    } catch (error) {
      console.error('Preview error:', error);
      alert('Error loading preview: ' + error.message);
    }
  };

  const handleUploadClick = () => {
    if (onNavigate) {
      onNavigate('files');
    }
  };

  const getStats = () => {
    const uploadedCount = uploadedFiles.length;
    const missingCount = datasets.length - uploadedCount;
    
    let lastUpdated = null;
    let lastUploadedFile = null;
    
    if (uploadedFiles.length > 0) {
      const filesWithDates = uploadedFiles
        .map(f => ({
          file: f,
          date: f.uploadedAt?.toDate?.()
        }))
        .filter(item => item.date instanceof Date && !isNaN(item.date));
      
      if (filesWithDates.length > 0) {
        const mostRecent = filesWithDates.reduce((latest, current) => 
          current.date > latest.date ? current : latest
        );
        lastUpdated = mostRecent.date;
        lastUploadedFile = mostRecent.file;
      }
    }
    
    return { uploadedCount, missingCount, lastUpdated, lastUploadedFile };
  };

  const stats = getStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center mb-12">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-yellow-400 to-amber-500 rounded-2xl mb-6 shadow-xl">
          <Globe className="w-10 h-10 text-yellow-900" />
        </div>
        <h1 className="text-5xl font-bold text-gray-900 mb-4 leading-tight">
          Commission on Filipinos Overseas
        </h1>
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-semibold text-gray-800 mb-3">
            Statistical Profile of Registered Filipino Emigrants
          </h2>
          <p className="text-lg text-gray-600">
            Visualizing migration patterns, demographics, and destinations from 1981 to 2020
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <span className="text-4xl font-bold text-green-600">{stats.uploadedCount}</span>
          </div>
          <h4 className="text-lg font-semibold text-gray-900 mb-1">Datasets Uploaded</h4>
          <p className="text-sm text-gray-600">Ready for analysis</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Calendar className="w-6 h-6 text-blue-600" />
            </div>
            <div className="text-right">
              <span className="text-2xl font-bold text-blue-600 block">
                {stats.lastUpdated 
                  ? new Date(stats.lastUpdated).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric',
                      year: 'numeric'
                    })
                  : 'Not yet'}
              </span>
            </div>
          </div>
          <h4 className="text-lg font-semibold text-gray-900 mb-1">Last Updated</h4>
          <p className="text-sm text-gray-600">
            {stats.lastUpdated 
              ? `${Math.floor((Date.now() - stats.lastUpdated) / (1000 * 60 * 60 * 24))} days ago`
              : 'Upload to begin'}
          </p>
          {stats.lastUploadedFile && (
            <div className="mt-3 pt-3 border-t border-gray-200">
              <p className="text-xs font-medium text-gray-700">
                {stats.lastUploadedFile.type}
              </p>
            </div>
          )}
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="p-3 bg-amber-100 rounded-lg">
              <Database className="w-6 h-6 text-amber-600" />
            </div>
            <span className="text-4xl font-bold text-amber-600">{stats.missingCount}</span>
          </div>
          <h4 className="text-lg font-semibold text-gray-900 mb-1">Pending Upload</h4>
          <p className="text-sm text-gray-600">More datasets available</p>
        </div>
      </div>

      {/* About Section */}
      <div className="bg-gradient-to-br from-yellow-50 to-amber-50 rounded-2xl shadow-sm border border-yellow-200 p-8">
        <h3 className="text-2xl font-bold text-gray-900 mb-4">
          About This Platform
        </h3>
        <div className="text-gray-700 space-y-4 leading-relaxed">
          <p>
            The Statistical Profile of Registered Filipino Emigrants offers a visual and data-driven glimpse into the movement of Filipinos across the globe. Built upon decades of data collected by the Commission on Filipinos Overseas (CFO), this platform transforms official migration statistics into meaningful insights about the Filipino diaspora — their origins, destinations, occupations, and aspirations abroad.
          </p>
          <p>
            Through this interactive system, users can explore how migration trends have evolved from the early 1980s to the present — reflecting changes in demographics, education, civil status, and more. Every dataset tells a story of journeys made, opportunities pursued, and connections maintained between the Philippines and the rest of the world.
          </p>
          <div className="flex items-start gap-3 mt-6 p-4 bg-white/60 rounded-lg border border-yellow-300">
            <span className="text-2xl">💡</span>
            <p className="italic text-gray-800 font-medium">
              Every number reflects a life, a family, and a journey beyond borders.
            </p>
          </div>
        </div>
      </div>

      {/* Datasets Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-3xl font-bold text-gray-900 mb-2">
              Available Datasets
            </h3>
            <p className="text-gray-600">
              Click "View Data" to preview CSV content or upload missing datasets
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {datasets.map((dataset) => {
            const status = getDatasetStatus(dataset.type);
            const isUploaded = status !== null;

            return (
              <div
                key={dataset.type}
                className={`group rounded-xl border-2 p-5 transition-all hover:shadow-lg ${
                  isUploaded
                    ? 'bg-white border-green-200 hover:border-green-300'
                    : 'bg-gray-50 border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <FileSpreadsheet className={`w-7 h-7 ${isUploaded ? 'text-green-600' : 'text-gray-400'}`} />
                  <div className={`p-1.5 rounded-full ${isUploaded ? 'bg-green-100' : 'bg-gray-200'}`}>
                    {isUploaded ? (
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    ) : (
                      <XCircle className="w-4 h-4 text-gray-500" />
                    )}
                  </div>
                </div>

                <h4 className="font-bold text-gray-900 text-lg mb-3">{dataset.name}</h4>
                
                <div className="mb-4 space-y-2 min-h-[60px]">
                  {isUploaded ? (
                    <>
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-600">Coverage:</span>
                        <span className="font-semibold text-gray-900">{status.yearRange}</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-600">Records:</span>
                        <span className="font-semibold text-gray-900">{status.records?.toLocaleString()}</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <span className="text-xs text-gray-500 italic">Not uploaded</span>
                    </div>
                  )}
                </div>

                {isUploaded ? (
                  <button 
                    onClick={() => handleView(dataset.type, status.collectionName)}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 group-hover:gap-3"
                  >
                    <Eye className="w-4 h-4" />
                    View Data
                    <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                ) : (
                  <button 
                    onClick={handleUploadClick}
                    className="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 text-sm font-semibold py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    Upload File
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* CTA Section with your image */}
      <div
        className="rounded-2xl shadow-lg overflow-hidden"
        style={{
          backgroundImage: `
            linear-gradient(rgba(251, 191, 36, 0.75), rgba(217, 119, 6, 0.85)),
            url('/Emigrants-cover.jpg')
          `,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="p-12 text-center">
          <div className="max-w-2xl mx-auto">
            <h3 className="text-3xl font-bold text-gray-900 mb-4">
              Ready to Add More Data?
            </h3>
            <p className="text-lg text-gray-800 mb-8">
              Upload additional datasets to unlock comprehensive migration insights and visualizations
            </p>
            <button 
              onClick={handleUploadClick}
              className="inline-flex items-center gap-3 bg-white hover:bg-gray-50 text-gray-900 font-bold py-4 px-8 rounded-xl shadow-lg transition-all transform hover:scale-105"
            >
              <Upload className="w-5 h-5" />
              Go to File Upload
              <ArrowUpRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      {showPreview && previewData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="bg-gradient-to-r from-yellow-400 to-amber-500 p-6 flex items-center justify-between flex-shrink-0">
              <div>
                <h3 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  <FileSpreadsheet className="w-6 h-6" />
                  {previewData.type} Dataset
                </h3>
                <p className="text-sm text-gray-800 mt-1">
                  {previewData.totalRows} rows × {previewData.columns?.length} columns
                </p>
              </div>
              <button 
                onClick={() => setShowPreview(false)}
                className="bg-white hover:bg-gray-100 text-gray-900 rounded-lg p-2 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="flex-1 overflow-auto p-6">
              {previewData.data.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead className="sticky top-0 bg-white">
                      <tr className="bg-gray-100">
                        <th className="border-2 border-gray-300 px-4 py-3 text-left text-sm font-bold text-gray-900">
                          #
                        </th>
                        {previewData.columns.map((col, idx) => (
                          <th key={idx} className="border-2 border-gray-300 px-4 py-3 text-left text-sm font-bold text-gray-900">
                            {col.charAt(0).toUpperCase() + col.slice(1)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.data.map((row, rowIdx) => (
                        <tr 
                          key={rowIdx} 
                          className={`${rowIdx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-yellow-50 transition-colors`}
                        >
                          <td className="border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-600">
                            {rowIdx + 1}
                          </td>
                          {previewData.columns.map((col, colIdx) => (
                            <td key={colIdx} className="border border-gray-300 px-4 py-2 text-sm text-gray-800">
                              {typeof row[col] === 'number' 
                                ? row[col].toLocaleString() 
                                : String(row[col] || '-')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12">
                  <FileSpreadsheet className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600 text-lg">No data available</p>
                </div>
              )}
            </div>
            
            <div className="bg-gray-50 px-6 py-4 flex-shrink-0 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Displaying <span className="font-semibold">{previewData.totalRows}</span> rows from CSV file
                </div>
                <button 
                  onClick={() => setShowPreview(false)}
                  className="bg-gray-800 hover:bg-gray-900 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


export default App;