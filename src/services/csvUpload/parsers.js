
import { CSV_CONFIGS } from './config';

// Validation helpers
export const shouldSkipRow = (value) => {
  if (!value) return true;
  const normalized = value.toString().trim().toUpperCase();
  return normalized === 'TOTAL' || 
         normalized === 'T O T A L' || 
         normalized === 'ANNUAL AVERAGE' ||
         normalized === '' ||
         normalized === 'NOT REPORTED' ||
         normalized === 'NO RESPONSE' ||
         normalized === '%' ||
         normalized === 'SEX RATIO' ||
         normalized === '%INC. (DEC.)' ||
         normalized === '% INC. (DEC.)';
};

export const isYearColumn = (header) => {
  const trimmed = header.toString().trim();
  return /^\d{4}$/.test(trimmed) && parseInt(trimmed) >= 1980 && parseInt(trimmed) <= 2025;
};

export const isYearValue = (value) => {
  const trimmed = String(value).trim();
  return /^\d{4}$/.test(trimmed) && parseInt(trimmed) >= 1980 && parseInt(trimmed) <= 2025;
};

export const parseValue = (val) => {
  if (!val || val === '') return 0;
  const str = val.toString().replace(/,/g, '').trim();
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
};

export const normalizeColumnName = (name) => {
  return name.toString().trim().toUpperCase();
};

export const isValidDataRow = (row, headers, categoryColumn) => {
  const categoryValue = row[categoryColumn];
  
  if (!categoryValue || categoryValue.toString().trim() === '') {
    return false;
  }
  
  const categoryStr = categoryValue.toString().trim().toUpperCase();
  
  if (categoryStr === normalizeColumnName(categoryColumn)) {
    return false;
  }
  
  if (shouldSkipRow(categoryValue)) {
    return false;
  }
  
  const hasLetters = /[a-zA-Z]/.test(categoryStr);
  if (!hasLetters && /^\d+$/.test(categoryStr)) {
    return false;
  }
  
  const yearColumns = headers.filter(h => isYearColumn(h));
  const hasValidData = yearColumns.some(yearCol => {
    const val = parseValue(row[yearCol]);
    return val > 0;
  });
  
  return hasValidData;
};

// Category-based parser (Age, Occu, Educ, PlaceOfOrigin, AllCountries)
export const transformCategoryBasedData = (data, type, config) => {
  if (!data || data.length === 0) return [];
  
  const transformed = [];
  const headers = Object.keys(data[0]);
  
  const columnsToCheck = config.alternateColumns || [config.categoryColumn];
  let actualCategoryColumn = null;
  
  for (const colName of columnsToCheck) {
    const found = headers.find(h => normalizeColumnName(h) === normalizeColumnName(colName));
    if (found) {
      actualCategoryColumn = found;
      break;
    }
  }
  
  if (!actualCategoryColumn) {
    console.error(`Could not find category column for ${type}`);
    return [];
  }
  
  const yearColumns = headers.filter(h => isYearColumn(h)).sort();
  
  console.log(`📊 Processing ${type}: ${yearColumns.length} years, ${data.length} rows`);
  
  let skippedRows = 0;
  let processedRows = 0;
  
  data.forEach((row) => {
    if (!isValidDataRow(row, headers, actualCategoryColumn)) {
      skippedRows++;
      return;
    }
    
    processedRows++;
    const categoryValue = row[actualCategoryColumn].trim();
    
    yearColumns.forEach(yearCol => {
      const value = parseValue(row[yearCol]);
      
      if (value > 0) {
        const record = {
          year: parseInt(yearCol),
          value: value,
          type: type,
          [type === 'AllCountries' || type === 'PlaceOfOrigin' ? 'location' : 'category']: categoryValue,
          timestamp: new Date()
        };
        
        transformed.push(record);
      }
    });
  });

  console.log(`✅ ${type}: ${transformed.length} records (${processedRows} rows, ${skippedRows} skipped)`);
  
  return transformed;
};

// Year-based parser (Sex, MajorCountry, CivilStatus)
export const transformYearBasedData = (data, type, config) => {
  if (!data || data.length === 0) return [];
  
  const transformed = [];
  const headers = Object.keys(data[0]);
  const normHeaders = headers.map(h => normalizeColumnName(h));
  
  const activeDataColumns = [];
  config.dataColumns.forEach(expectedCol => {
    const idx = normHeaders.findIndex(h => h === normalizeColumnName(expectedCol));
    if (idx !== -1) {
      activeDataColumns.push({
        originalHeader: headers[idx],
        displayName: expectedCol
      });
    }
  });
  
  console.log(`📊 Processing ${type}: ${activeDataColumns.length} categories, ${data.length} rows`);
  
  if (activeDataColumns.length === 0) {
    console.warn(`⚠️ No data columns found for ${type}`);
    return [];
  }
  
  data.forEach((row) => {
    const yearValue = row[config.yearColumn];
    
    if (!yearValue || !isYearValue(yearValue)) {
      return;
    }
    
    const year = parseInt(String(yearValue).trim());
    
    activeDataColumns.forEach(col => {
      const value = parseValue(row[col.originalHeader]);
      
      if (value > 0) {
        const record = {
          year: year,
          value: value,
          type: type,
          
          [type === 'MajorCountry' ? 'location' : 'category']: col.displayName,
          timestamp: new Date()
        };
        
        transformed.push(record);
      }
    });
  });
  
  console.log(`✅ ${type}: ${transformed.length} records`);
  return transformed;
};

// Main transform dispatcher
export const transformData = (data, type) => {
  const config = CSV_CONFIGS[type];
  
  if (!config) {
    throw new Error(`Unknown CSV type: ${type}`);
  }
  
  if (config.structure === 'categories') {
    return transformCategoryBasedData(data, type, config);
  } else if (config.structure === 'year-based') {
    return transformYearBasedData(data, type, config);
  }
  
  return [];
};
