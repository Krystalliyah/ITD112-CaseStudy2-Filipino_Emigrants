import React, { useState, useEffect } from 'react';
import { TrendingUp, Loader2, MapPin, Filter, X, Crown } from 'lucide-react';
import { getCollectionStats, getYearlyTrend, getGroupedData } from '../services/emigrantsService';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart } from 'recharts';

const COUNTRY_COLORS = ['#EAB308', '#F59E0B', '#F97316', '#EF4444', '#EC4899', '#A855F7', '#8B5CF6', '#6366F1', '#3B82F6', '#10B981', '#14B8A6', '#06B6D4', '#0EA5E9', '#6366F1', '#8B5CF6', '#A855F7', '#D946EF', '#EC4899', '#F43F5E', '#EF4444'];

function StatsCards({ stats, dominantCategory, filteredCount, filteredCategories }) {
  const totalEmigrants = filteredCount || stats.totalRecords;
  const displayCategories = filteredCategories || stats.categories;
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
      <div className="bg-gradient-to-br from-yellow-50 via-yellow-100 to-yellow-50 rounded-xl p-6 shadow-lg border border-yellow-200 hover:shadow-xl transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <p className="text-gray-700 text-sm font-semibold uppercase tracking-wide">Total Emigrants</p>
          <div className="bg-yellow-200 p-2 rounded-lg">
            <TrendingUp size={20} className="text-yellow-600" />
          </div>
        </div>
        <p className="text-4xl font-bold text-yellow-600 mb-1">
          {totalEmigrants.toLocaleString()}
        </p>
        <p className="text-xs text-gray-500">Across all filtered countries</p>
      </div>
      
      <div className="bg-gradient-to-br from-orange-50 via-orange-100 to-orange-50 rounded-xl p-6 shadow-lg border border-orange-200 hover:shadow-xl transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <p className="text-gray-700 text-sm font-semibold uppercase tracking-wide">Countries</p>
          <div className="bg-orange-200 p-2 rounded-lg">
            <MapPin size={20} className="text-orange-600" />
          </div>
        </div>
        <p className="text-4xl font-bold text-orange-600 mb-1">
          {displayCategories}
        </p>
        <p className="text-xs text-gray-500">Destination countries</p>
      </div>
      
      <div className="bg-gradient-to-br from-purple-50 via-purple-100 to-purple-50 rounded-xl p-6 shadow-lg border border-purple-200 hover:shadow-xl transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <p className="text-gray-700 text-sm font-semibold uppercase tracking-wide">Year Range</p>
          <div className="bg-purple-200 p-2 rounded-lg">
            <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        </div>
        <p className="text-3xl font-bold text-purple-600 mb-1">
          {stats.yearRange}
        </p>
        <p className="text-xs text-gray-500">Data collection period</p>
      </div>

      {dominantCategory && (
        <div className="bg-gradient-to-br from-amber-50 via-amber-100 to-amber-50 rounded-xl p-6 shadow-lg border border-amber-200 hover:shadow-xl transition-shadow relative overflow-hidden">
          <div className="absolute top-2 right-2">
            <Crown size={24} className="text-amber-500 opacity-20" />
          </div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-gray-700 text-sm font-semibold uppercase tracking-wide">Top Destination</p>
            <div className="bg-amber-200 p-2 rounded-lg">
              <Crown size={20} className="text-amber-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-amber-600 mb-1 truncate">
            {dominantCategory.name}
          </p>
          <p className="text-xs text-gray-500">
            {dominantCategory.count.toLocaleString()} emigrants ({dominantCategory.percentage}%)
          </p>
        </div>
      )}
    </div>
  );
}

function MajorCountriesAnalytics({ collection, name }) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [trendData, setTrendData] = useState([]);
  const [allTrendData, setAllTrendData] = useState([]);
  const [topCountries, setTopCountries] = useState([]);
  const [allCountries, setAllCountries] = useState([]);
  const [showFilter, setShowFilter] = useState(false);
  
  const [yearRange, setYearRange] = useState({ from: '', to: '' });
  const [availableYears, setAvailableYears] = useState([]);
  const [selectedCountries, setSelectedCountries] = useState([]);
  const [tempYearRange, setTempYearRange] = useState({ from: '', to: '' });
  const [tempSelectedCountries, setTempSelectedCountries] = useState([]);
  const [dominantCategory, setDominantCategory] = useState(null);

  useEffect(() => {
    loadData();
  }, [collection]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, yearlyData, groupedData] = await Promise.all([
        getCollectionStats(collection),
        getYearlyTrend(collection),
        getGroupedData(collection, null)
      ]);
      
      setStats(statsData);
      setAllTrendData(yearlyData);
      setTrendData(yearlyData);
      setAllCountries(groupedData);
      setTopCountries(groupedData);
      
      // Calculate dominant category from all data
      calculateDominant(groupedData);
      
      const years = yearlyData.map(item => item.year).sort((a, b) => a - b);
      setAvailableYears(years);
      
      if (years.length > 0) {
        setYearRange({ from: years[0], to: years[years.length - 1] });
        setTempYearRange({ from: years[0], to: years[years.length - 1] });
      }
      
      const countryNames = groupedData.map(c => c.name);
      setSelectedCountries(countryNames);
      setTempSelectedCountries(countryNames);
    } catch (error) {
      console.error('Error loading major countries analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateDominant = (data) => {
    if (!data || data.length === 0) {
      setDominantCategory(null);
      return;
    }

    const dominant = data.reduce((max, item) =>
      item.value > max.value ? item : max
    , data[0]);

    const total = data.reduce((sum, item) => sum + item.value, 0);

    setDominantCategory({
      name: dominant.name,
      count: dominant.value,
      percentage: ((dominant.value / total) * 100).toFixed(1)
    });
  };
  
  const applyFilters = () => {
    setYearRange(tempYearRange);
    setSelectedCountries(tempSelectedCountries);
    
    // If we have stats.data, filter from raw data by both year and country
    if (stats?.data && stats.data.length > 0) {
      // Determine the grouping key (location or category)
      const sampleRecord = stats.data[0];
      const groupKey = sampleRecord.location ? 'location' : sampleRecord.category ? 'category' : null;
      
      if (groupKey) {
        // Filter by year range first
        const filteredByYear = stats.data.filter(
          item => item.year >= tempYearRange.from && item.year <= tempYearRange.to
        );
        
        // Then group by country/location and filter by selected countries
        const grouped = {};
        filteredByYear.forEach(item => {
          const categoryName = item[groupKey];
          if (!categoryName) return;
          
          const categoryStr = String(categoryName).trim();
          
          // Only include if category is selected
          if (tempSelectedCountries.includes(categoryStr)) {
            if (!grouped[categoryStr]) {
              grouped[categoryStr] = 0;
            }
            grouped[categoryStr] += Number(item.value) || 0;
          }
        });
        
        // Convert to array and sort
        const groupedArray = Object.entries(grouped)
          .map(([name, value]) => ({ name, value }))
          .filter(item => item.value > 0)
          .sort((a, b) => b.value - a.value);
        
        setTopCountries(groupedArray);
        
        // Recalculate dominant category from filtered data
        calculateDominant(groupedArray);
        
        // Filter yearly trend by year range and selected countries
        const trendGrouped = {};
        filteredByYear.forEach(item => {
          const categoryName = item[groupKey];
          if (!categoryName) return;
          
          const categoryStr = String(categoryName).trim();
          
          if (tempSelectedCountries.includes(categoryStr)) {
            if (!trendGrouped[item.year]) {
              trendGrouped[item.year] = 0;
            }
            trendGrouped[item.year] += Number(item.value) || 0;
          }
        });
        
        const trendArray = Object.entries(trendGrouped)
          .map(([year, value]) => ({ year: parseInt(year), value }))
          .sort((a, b) => a.year - b.year);
        
        setTrendData(trendArray);
      }
    } else {
      // Fallback to old method if stats.data not available
      // Filter trend data by year range
      const filteredTrend = allTrendData.filter(item => 
        item.year >= tempYearRange.from && item.year <= tempYearRange.to
      );
      setTrendData(filteredTrend);
      
      // Filter countries by selected countries
      const filteredCountries = allCountries.filter(country => 
        tempSelectedCountries.includes(country.name)
      );
      setTopCountries(filteredCountries);
      
      // Recalculate dominant category from filtered data
      calculateDominant(filteredCountries);
    }
    
    setShowFilter(false);
  };

  const resetFilters = () => {
    const years = allTrendData.map(item => item.year).sort((a, b) => a - b);
    const reset = { from: years[0], to: years[years.length - 1] };
    const allCountryNames = allCountries.map(c => c.name);
    
    setTempYearRange(reset);
    setTempSelectedCountries(allCountryNames);
    setYearRange(reset);
    setSelectedCountries(allCountryNames);
    setTrendData(allTrendData);
    setTopCountries(allCountries);
    
    // Recalculate dominant category from all data
    calculateDominant(allCountries);
  };

  const toggleCountry = (countryName) => {
    setTempSelectedCountries(prev => 
      prev.includes(countryName)
        ? prev.filter(c => c !== countryName)
        : [...prev, countryName]
    );
  };

  const selectAllCountries = () => {
    setTempSelectedCountries(allCountries.map(c => c.name));
  };

  const deselectAllCountries = () => {
    setTempSelectedCountries([]);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-md p-12 text-center">
        <Loader2 size={64} className="mx-auto mb-4 text-yellow-500 animate-spin" />
        <p className="text-gray-600 text-lg">Loading analytics data...</p>
      </div>
    );
  }

  if (stats?.totalRecords === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
          <TrendingUp size={64} className="mx-auto mb-4 text-gray-300" />
          <p className="text-gray-600 text-lg mb-2">No Data Available</p>
          <p className="text-gray-500 text-sm">Upload CSV files to view analytics for {name}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          onClick={() => setShowFilter(!showFilter)}
          className="flex items-center gap-2 px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg transition-colors shadow-md"
        >
          <Filter size={18} />
          Filter
        </button>
      </div>

      {showFilter && (
        <div className="bg-white rounded-xl shadow-lg p-6 border-2 border-yellow-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Filter Options</h3>
            <button
              onClick={() => setShowFilter(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={20} />
            </button>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Year Range
            </label>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <label className="block text-xs text-gray-600 mb-1">From</label>
                <select
                  value={tempYearRange.from}
                  onChange={(e) => setTempYearRange({ ...tempYearRange, from: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                >
                  {availableYears.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-xs text-gray-600 mb-1">To</label>
                <select
                  value={tempYearRange.to}
                  onChange={(e) => setTempYearRange({ ...tempYearRange, to: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                >
                  {availableYears.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">
                Countries/Categories
              </label>
              <div className="flex gap-2">
                <button
                  onClick={selectAllCountries}
                  className="text-xs text-yellow-600 hover:text-yellow-700 font-medium"
                >
                  Select All
                </button>
                <span className="text-gray-400">|</span>
                <button
                  onClick={deselectAllCountries}
                  className="text-xs text-gray-600 hover:text-gray-700 font-medium"
                >
                  Deselect All
                </button>
              </div>
            </div>
            <div className="max-h-60 overflow-y-auto border border-gray-300 rounded-lg p-3 bg-gray-50">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {allCountries.map((country, index) => (
                  <label
                    key={index}
                    className="flex items-center gap-2 cursor-pointer hover:bg-yellow-50 p-2 rounded"
                  >
                    <input
                      type="checkbox"
                      checked={tempSelectedCountries.includes(country.name)}
                      onChange={() => toggleCountry(country.name)}
                      className="w-4 h-4 text-yellow-500 border-gray-300 rounded focus:ring-yellow-500"
                    />
                    <span className="text-sm text-gray-700">{country.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={applyFilters}
              className="flex-1 px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg transition-colors font-medium"
            >
              Apply Filters
            </button>
            <button
              onClick={resetFilters}
              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition-colors font-medium"
            >
              Reset
            </button>
          </div>
        </div>
      )}

      <StatsCards 
        stats={stats} 
        dominantCategory={dominantCategory}
        filteredCount={topCountries.reduce((sum, item) => sum + item.value, 0)}
        filteredCategories={topCountries.length}
      />

      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center gap-3 mb-4">
          <TrendingUp size={24} className="text-yellow-500" />
          <h3 className="text-xl font-semibold text-gray-800">
            Major Countries Emigration Trend Over Years
          </h3>
        </div>
        <p className="text-gray-600 mb-4 text-sm">
          Year-over-year changes in emigration to major destination countries {yearRange.from && `(${yearRange.from}-${yearRange.to})`}
        </p>
        <ResponsiveContainer width="100%" height={450}>
          <LineChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="year" />
            <YAxis label={{ value: 'Number of Emigrants', angle: -90, position: 'insideLeft' }} />
            <Tooltip formatter={(value) => value.toLocaleString()} />
            <Legend />
            <Line 
              type="monotone" 
              dataKey="value" 
              stroke="#EAB308" 
              strokeWidth={3}
              name="Total Emigrants"
              dot={{ fill: '#EAB308', r: 5 }}
              activeDot={{ r: 7 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center gap-3 mb-4">
          <MapPin size={24} className="text-yellow-500" />
          <h3 className="text-xl font-semibold text-gray-800">
            Top Major Destination Countries
          </h3>
        </div>
        <p className="text-gray-600 mb-4 text-sm">
          Ranking of major countries by total emigrant count {selectedCountries.length < allCountries.length && `(${selectedCountries.length} selected)`}
        </p>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={topCountries}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="name" 
              angle={-45} 
              textAnchor="end" 
              height={100}
              fontSize={12}
            />
            <YAxis />
            <Tooltip formatter={(value) => value.toLocaleString()} />
            <Legend />
            <Bar dataKey="value" fill="#EAB308" name="Total Emigrants" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center gap-3 mb-4">
          <TrendingUp size={24} className="text-yellow-500" />
          <h3 className="text-xl font-semibold text-gray-800">
            Yearly Trend with Growth Rate
          </h3>
        </div>
        <p className="text-gray-600 mb-4 text-sm">
          Combined view: Total emigrants (bars) and trend line {yearRange.from && `(${yearRange.from}-${yearRange.to})`}
        </p>
        <ResponsiveContainer width="100%" height={450}>
          <ComposedChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="year" />
            <YAxis />
            <Tooltip formatter={(value) => value.toLocaleString()} />
            <Legend />
            <Bar dataKey="value" fill="#FCD34D" name="Total Emigrants" />
            <Line 
              type="monotone" 
              dataKey="value" 
              stroke="#DC2626" 
              strokeWidth={2}
              name="Trend Line"
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center gap-3 mb-4">
          <MapPin size={24} className="text-yellow-500" />
          <h3 className="text-xl font-semibold text-gray-800">
            Major Countries Summary
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {topCountries.map((country, index) => (
            <div 
              key={index}
              className={`rounded-lg p-4 border-2 relative transition-all ${
                dominantCategory?.name === country.name
                  ? 'bg-gradient-to-br from-yellow-100 to-orange-100 border-yellow-400 ring-2 ring-yellow-300'
                  : 'bg-gradient-to-br from-yellow-50 to-orange-50 border-yellow-200'
              }`}
            >
              {dominantCategory?.name === country.name && (
                <div className="absolute top-2 right-2">
                  <Crown size={18} className="text-yellow-600" />
                </div>
              )}
              <h4 className="text-sm font-medium text-gray-600 mb-1">{country.name}</h4>
              <p className="text-2xl font-bold text-gray-900">
                {country.value.toLocaleString()}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {((country.value / topCountries.reduce((sum, c) => sum + c.value, 0)) * 100).toFixed(1)}% of filtered total
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default MajorCountriesAnalytics;