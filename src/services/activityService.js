import { db } from '../firebase';
import { collection, addDoc, query, where, orderBy, limit, getDocs } from 'firebase/firestore';

const ACTIVITIES_COLLECTION = 'user_activities';

/**
 * Log an activity (upload or delete)
 * @param {string} userId - The user's Firebase UID
 * @param {string} type - 'uploaded' or 'deleted'
 * @param {object} details - Activity details
 */
export const logActivity = async (userId, type, details) => {
  try {
    console.log('📝 Logging activity:', { userId, type, details });
    
    const activity = {
      userId,
      type, // 'uploaded' or 'deleted'
      timestamp: new Date(),
      ...details // fileName, datasetType, recordsCount, etc.
    };
    
    const docRef = await addDoc(collection(db, ACTIVITIES_COLLECTION), activity);
    console.log('✅ Activity logged with ID:', docRef.id, activity);
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('❌ Error logging activity:', error);
    throw error;
  }
};

/**
 * Log an upload activity
 */
export const logUploadActivity = async (userId, fileName, datasetType, recordsCount) => {
  return logActivity(userId, 'uploaded', {
    fileName,
    datasetType,
    recordsCount
  });
};

/**
 * Log a delete activity
 */
export const logDeleteActivity = async (userId, datasetType, recordsCount) => {
  return logActivity(userId, 'deleted', {
    datasetType,
    recordsCount
  });
};

/**
 * Get user's recent activities
 * @param {string} userId - The user's Firebase UID
 * @param {number} limitCount - Number of activities to fetch
 */
export const getUserActivities = async (userId, limitCount = 10) => {
  try {
    const q = query(
      collection(db, ACTIVITIES_COLLECTION),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc'),
      limit(limitCount)
    );
    
    const snapshot = await getDocs(q);
    const activities = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    return activities;
  } catch (error) {
    console.error('❌ Error fetching activities:', error);
    return [];
  }
};

/**
 * Get all activities for admin view (optional)
 */
export const getAllActivities = async (limitCount = 50) => {
  try {
    const q = query(
      collection(db, ACTIVITIES_COLLECTION),
      orderBy('timestamp', 'desc'),
      limit(limitCount)
    );
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('❌ Error fetching all activities:', error);
    return [];
  }
};