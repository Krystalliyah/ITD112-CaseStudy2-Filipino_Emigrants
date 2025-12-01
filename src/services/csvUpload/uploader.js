import Papa from 'papaparse';
import { db, auth } from '../../firebase';
import { detectCSVType, COLLECTIONS, CSV_CONFIGS, UPLOADED_FILES_COLLECTION } from './config';
import { transformData, normalizeColumnName, isYearColumn } from './parsers';
import { collection, writeBatch, doc, query, orderBy, getDocs, setDoc, deleteDoc, where } from 'firebase/firestore';
import { logUploadActivity, logDeleteActivity } from '../activityService';

// Batch write to Firebase
const batchWrite = async (collectionName, data, onProgress) => {
  const BATCH_SIZE = 500;
  const batches = [];
  
  for (let i = 0; i < data.length; i += BATCH_SIZE) {
    const batch = writeBatch(db);
    const chunk = data.slice(i, i + BATCH_SIZE);
    
    chunk.forEach(item => {
      const docRef = doc(collection(db, collectionName));
      batch.set(docRef, item);
    });
    
    batches.push(batch);
  }
  
  for (let i = 0; i < batches.length; i++) {
    await batches[i].commit();
    if (onProgress) {
      onProgress((i + 1) / batches.length * 100);
    }
  }
};

// Track uploaded file WITH CSV PREVIEW
const trackUploadedFile = async (fileName, type, collectionName, recordsUploaded, csvPreview) => {
  try {
    const fileDoc = {
      fileName,
      type,
      collectionName,
      recordsUploaded,
      uploadedAt: new Date(),
      timestamp: new Date()
    };
    

    if (csvPreview && csvPreview.headers && csvPreview.rows) {
      fileDoc.csvPreview = csvPreview;
      console.log('✅ Saving file with CSV preview');
    } else {
      console.warn('⚠️ No CSV preview to save');
    }
    
    const docRef = doc(collection(db, UPLOADED_FILES_COLLECTION));
    await setDoc(docRef, fileDoc);
    
    return { success: true };
  } catch (error) {
    console.error('Error tracking file:', error);
    throw error;
  }
};

// Main upload function
export const uploadCSV = async (file, onProgress) => {
  return new Promise((resolve, reject) => {
    const type = detectCSVType(file.name);
    
    if (!type) {
      reject(new Error('Unknown CSV type. Filename must contain: Age, Sex, AllCountries, MajorCountry, Occu, CivilStatus, Educ, or PlaceOfOrigin'));
      return;
    }
    
    const collectionName = COLLECTIONS[type];
    const config = CSV_CONFIGS[type];
    
    Papa.parse(file, {
      header: false,
      skipEmptyLines: true,
      dynamicTyping: false,
      complete: async (results) => {
        try {
          if (onProgress) onProgress(10);
          
          if (!results.data || results.data.length === 0) {
            reject(new Error('CSV file is empty'));
            return;
          }
          
          // Find header row
          let headerRowIndex = 0;
          let headerRow = null;
          
          for (let i = 0; i < Math.min(results.data.length, 5); i++) {
            const row = results.data[i];
            const normRow = Object.values(row).map(v => 
              v ? v.toString().trim().toUpperCase() : ''
            );
            
            if (config.structure === 'year-based') {
              const hasYearCol = normRow.some(v => v === 'YEAR');
              const hasDataCol = config.dataColumns.some(dc => 
                normRow.some(v => v === normalizeColumnName(dc))
              );
              
              if (hasYearCol && hasDataCol) {
                headerRowIndex = i;
                headerRow = row;
                break;
              }
            } else {
              const columnsToCheck = config.alternateColumns || [config.categoryColumn];
              const hasCategoryCol = columnsToCheck.some(colName => 
                normRow.some(v => v === normalizeColumnName(colName))
              );
              const yearCount = normRow.filter(v => 
                /^\d{4}$/.test(v) && parseInt(v) >= 1980 && parseInt(v) <= 2025
              ).length;
              
              if (hasCategoryCol && yearCount >= 2) {
                headerRowIndex = i;
                headerRow = row;
                break;
              }
            }
          }
          
          if (!headerRow) {
            reject(new Error(`Could not find header row in CSV: ${file.name}`));
            return;
          }
          
          const headers = Object.values(headerRow).map(h => 
            h ? h.toString().trim() : ''
          );
          
          // Convert to objects
          const dataRows = results.data.slice(headerRowIndex + 1).map(row => {
            const obj = {};
            headers.forEach((header, idx) => {
              obj[header] = row[idx] || '';
            });
            return obj;
          }).filter(row => {
            return Object.values(row).some(val => val && String(val).trim() !== '');
          });
          
          console.log(`\n📁 Uploading: ${file.name}`);
          console.log(`📋 Headers:`, headers);
          console.log(`📊 Data rows:`, dataRows.length);
          
          const transformedData = transformData(dataRows, type);
          
          if (transformedData.length === 0) {
            reject(new Error(`No valid data found in ${file.name}`));
            return;
          }
          
          // ✅ CREATE CSV PREVIEW - First 10 rows in original format
          const previewRows = dataRows.slice(0, 10).map(row => {
            const cleanRow = {};
            headers.forEach(header => {
              if (header && header.trim() !== '') {
                cleanRow[header] = row[header] || '';
              }
            });
            return cleanRow;
          });
          
          const cleanHeaders = headers.filter(h => h && h.trim() !== '');
          
          const csvPreview = {
            headers: cleanHeaders,
            rows: previewRows
          };
          
          console.log('📋 CSV Preview:');
          console.log('  Headers:', csvPreview.headers.length);
          console.log('  Rows:', csvPreview.rows.length);
          console.log('  Sample:', csvPreview.rows[0]);
          
          if (onProgress) onProgress(20);
          
          await batchWrite(collectionName, transformedData, (progress) => {
            if (onProgress) {
              onProgress(20 + (progress * 0.8));
            }
          });
          
          
          await trackUploadedFile(file.name, type, collectionName, transformedData.length, csvPreview);

          // ✅ LOG ACTIVITY
          const currentUser = auth.currentUser;
          if (currentUser) {
            await logUploadActivity(currentUser.uid, file.name, type, transformedData.length);
          }

          resolve({
            success: true,
            type,
            collection: collectionName,
            recordsUploaded: transformedData.length
          });
          
        } catch (error) {
          console.error('❌ Upload error:', error);
          reject(error);
        }
      },
      error: (error) => {
        reject(new Error(`CSV parsing failed: ${error.message}`));
      }
    });
  });
};

// Upload multiple files
export const uploadMultipleCSVs = async (files, onFileProgress, onOverallProgress) => {
  const results = [];
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    
    try {
      const result = await uploadCSV(file, (progress) => {
        if (onFileProgress) {
          onFileProgress(file.name, progress);
        }
      });
      
      results.push({ file: file.name, ...result });
      
      if (onOverallProgress) {
        onOverallProgress((i + 1) / files.length * 100);
      }
      
    } catch (error) {
      results.push({
        file: file.name,
        success: false,
        error: error.message
      });
    }
  }
  
  return results;
};

// Get uploaded files
export const getUploadedFiles = async () => {
  try {
    const q = query(
      collection(db, UPLOADED_FILES_COLLECTION),
      orderBy('uploadedAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error fetching uploaded files:', error);
    return [];
  }
};

// Delete dataset by type
export const deleteDatasetByType = async (type) => {
  try {
    // Find all uploaded files of this type
    const q = query(
      collection(db, UPLOADED_FILES_COLLECTION),
      where('type', '==', type)
    );
    const snapshot = await getDocs(q);
    
    let totalRecords = 0;
    
    // Calculate total records before deletion
    snapshot.docs.forEach((docSnapshot) => {
      totalRecords += docSnapshot.data().recordsUploaded || 0;
    });
    
    // Delete all tracking documents
    const batch = writeBatch(db);
    snapshot.docs.forEach((docSnapshot) => {
      batch.delete(docSnapshot.ref);
    });
    await batch.commit();
    
    // Delete the actual data collection
    const collectionName = COLLECTIONS[type];
    if (collectionName) {
      const dataQuery = query(collection(db, collectionName));
      const dataSnapshot = await getDocs(dataQuery);
      
      // Delete in batches
      const BATCH_SIZE = 500;
      for (let i = 0; i < dataSnapshot.docs.length; i += BATCH_SIZE) {
        const deleteBatch = writeBatch(db);
        const chunk = dataSnapshot.docs.slice(i, i + BATCH_SIZE);
        chunk.forEach((docSnapshot) => {
          deleteBatch.delete(docSnapshot.ref);
        });
        await deleteBatch.commit();
      }
      
      // ✅ LOG DELETE ACTIVITY
      const currentUser = auth.currentUser;
      if (currentUser) {
        await logDeleteActivity(currentUser.uid, type, dataSnapshot.docs.length);
      }
      
      return { success: true, deletedCount: dataSnapshot.docs.length };
    }
    
    return { success: true, deletedCount: 0 };
  } catch (error) {
    console.error('Error deleting dataset:', error);
    throw error;
  }
};

// Get data preview for a dataset
export const getDatasetPreview = async (collectionName, limit = 10) => {
  try {
    const q = query(collection(db, collectionName));
    const snapshot = await getDocs(q);
    const data = snapshot.docs.slice(0, limit).map(doc => ({ 
      id: doc.id, 
      ...doc.data() 
    }));
    return data;
  } catch (error) {
    console.error('Error fetching preview:', error);
    return [];
  }
};