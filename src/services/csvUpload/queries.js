import { db } from '../../firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';

// Query by year
export const getEmigrantDataByYear = async (collectionName, year) => {
  const q = query(
    collection(db, collectionName),
    where('year', '==', year)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

// Query by category
export const getEmigrantDataByCategory = async (collectionName, category) => {
  const q = query(
    collection(db, collectionName),
    where('category', '==', category)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

// Query by location
export const getEmigrantDataByLocation = async (collectionName, location) => {
  const q = query(
    collection(db, collectionName),
    where('location', '==', location)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

// Get total for a specific year (all categories combined)
export const getYearTotalForCollection = async (collectionName, year) => {
  try {
    const data = await getEmigrantDataByYear(collectionName, year);
    const total = data.reduce((sum, record) => sum + (record.value || 0), 0);
    
    return {
      year,
      total,
      breakdown: data.map(r => ({
        category: r.category || r.location,
        value: r.value
      }))
    };
  } catch (error) {
    console.error('Error getting year total:', error);
    return { year, total: 0, breakdown: [] };
  }
};

// Get total for a specific category (all years combined)
export const getCategoryTotalForCollection = async (collectionName, categoryOrLocation) => {
  try {
    let data = await getEmigrantDataByCategory(collectionName, categoryOrLocation);
    
    if (data.length === 0) {
      data = await getEmigrantDataByLocation(collectionName, categoryOrLocation);
    }
    
    const total = data.reduce((sum, record) => sum + (record.value || 0), 0);
    
    return {
      category: categoryOrLocation,
      total,
      yearlyBreakdown: data.map(r => ({
        year: r.year,
        value: r.value
      })).sort((a, b) => a.year - b.year)
    };
  } catch (error) {
    console.error('Error getting category total:', error);
    return { category: categoryOrLocation, total: 0, yearlyBreakdown: [] };
  }
};

// Get collection statistics
export const getCollectionStats = async (collectionName) => {
  try {
    const snapshot = await getDocs(collection(db, collectionName));
    const data = snapshot.docs.map(doc => doc.data());
    
    if (data.length === 0) {
      return {
        totalRecords: 0,
        categories: 0,
        yearRange: '-',
        data: []
      };
    }
    
    const uniqueCategories = new Set();
    data.forEach(record => {
      if (record.category) uniqueCategories.add(record.category);
      if (record.location) uniqueCategories.add(record.location);
    });
    
    const years = data.map(r => r.year).filter(y => y);
    const minYear = Math.min(...years);
    const maxYear = Math.max(...years);
    
    return {
      totalRecords: data.length,
      categories: uniqueCategories.size,
      yearRange: `${minYear} - ${maxYear}`,
      data: data
    };
  } catch (error) {
    console.error('Error fetching collection stats:', error);
    return {
      totalRecords: 0,
      categories: 0,
      yearRange: '-',
      data: []
    };
  }
};

// Get data grouped by category/location with optional year range filter
export const getGroupedData = async (collectionName, limit = null, yearStart = null, yearEnd = null) => {
  try {
    const snapshot = await getDocs(collection(db, collectionName));
    let data = snapshot.docs.map(doc => doc.data());
    
    console.log(`[getGroupedData] Total documents in ${collectionName}:`, data.length);
    
    // Filter by year range if provided
    if (yearStart !== null && yearEnd !== null) {
      data = data.filter(record => {
        const year = Number(record.year);
        return year >= yearStart && year <= yearEnd;
      });
      console.log(`[getGroupedData] After year filter (${yearStart}-${yearEnd}):`, data.length);
    }
    
    if (data.length === 0) return [];
    
    const sampleRecord = data[0];
    const groupKey = sampleRecord.location ? 'location' : sampleRecord.category ? 'category' : null;
    
    if (!groupKey) {
      console.error('No location or category field found');
      return [];
    }
    
    console.log(`[getGroupedData] Grouping by: ${groupKey}`);
    
    const grouped = {};
    data.forEach(record => {
      const key = record[groupKey];
      if (!key) return;
      
      const keyStr = String(key).trim();
      if (!grouped[keyStr]) {
        grouped[keyStr] = 0;
      }
      grouped[keyStr] += Number(record.value) || 0;
    });
    
    console.log('[getGroupedData] All unique countries:', Object.keys(grouped));
    console.log('[getGroupedData] Total unique countries found:', Object.keys(grouped).length);
    
    const result = Object.entries(grouped)
      .map(([name, value]) => ({ 
        name: String(name).trim(),
        value: Number(value)
      }))
      .filter(item => item.value > 0)
      .sort((a, b) => b.value - a.value);
    
    console.log('[getGroupedData] Result array length:', result.length);
    console.log('[getGroupedData] Limit parameter received:', limit);
    
    if (limit !== null && limit !== undefined && limit > 0) {
      console.warn(`[getGroupedData] Applying limit: ${limit}`);
      return result.slice(0, limit);
    }
    
    console.log(`[getGroupedData] Returning all ${result.length} items (no limit)`);
    return result;
  } catch (error) {
    console.error('Error fetching grouped data:', error);
    return [];
  }
};

// Get yearly trend with optional region/category filter
export const getYearlyTrend = async (collectionName, yearStart = null, yearEnd = null) => {
  try {
    const snapshot = await getDocs(collection(db, collectionName));
    let data = snapshot.docs.map(doc => doc.data());
    
    if (yearStart !== null && yearEnd !== null) {
      data = data.filter(record => {
        const year = Number(record.year);
        return year >= yearStart && year <= yearEnd;
      });
    }
    
    if (data.length === 0) return [];
    
    const sampleRecord = data[0];
    const groupKey = sampleRecord.location ? 'location' : sampleRecord.category ? 'category' : null;
    
    if (!groupKey) {
      console.error('No location or category field found');
      return [];
    }
    
    // Group by year AND category/location (for gender breakdown)
    const yearlyData = {};
    
    data.forEach(record => {
      const year = record.year;
      const category = record[groupKey]; 
      
      if (!year || !category) return;
      
      if (!yearlyData[year]) {
        yearlyData[year] = { year: parseInt(year), value: 0 };
      }
      
      
      yearlyData[year][category] = (yearlyData[year][category] || 0) + (Number(record.value) || 0);
      yearlyData[year].value += Number(record.value) || 0;
    });
    
    return Object.values(yearlyData).sort((a, b) => a.year - b.year);
      
  } catch (error) {
    console.error('Error fetching yearly trend:', error);
    return [];
  }
};