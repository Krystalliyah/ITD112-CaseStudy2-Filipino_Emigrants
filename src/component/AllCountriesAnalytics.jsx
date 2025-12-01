import React, { useState, useEffect } from 'react';
import { Globe, Loader2, Filter, X } from 'lucide-react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import {
  getCollectionStats,
  getGroupedData,
  getYearlyTrend
} from '../services/emigrantsService';

const COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2', '#F8B739'];

function StatsCards({ stats, filteredCount, filteredCountries }) {
  const totalEmigrants = filteredCount || stats.totalRecords;
  const displayCountries = filteredCountries || stats.categories;
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-gradient-to-br from-blue-50 via-blue-100 to-blue-50 rounded-xl p-6 shadow-lg border border-blue-200 hover:shadow-xl transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <p className="text-gray-700 text-sm font-semibold uppercase tracking-wide">Total Emigrants</p>
          <div className="bg-blue-200 p-2 rounded-lg">
            <Globe size={20} className="text-blue-600" />
          </div>
        </div>
        <p className="text-4xl font-bold text-blue-600 mb-1">
          {totalEmigrants.toLocaleString()}
        </p>
        <p className="text-xs text-gray-500">Across all filtered countries</p>
      </div>
      
      <div className="bg-gradient-to-br from-green-50 via-green-100 to-green-50 rounded-xl p-6 shadow-lg border border-green-200 hover:shadow-xl transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <p className="text-gray-700 text-sm font-semibold uppercase tracking-wide">Countries</p>
          <div className="bg-green-200 p-2 rounded-lg">
            <Filter size={20} className="text-green-600" />
          </div>
        </div>
        <p className="text-4xl font-bold text-green-600 mb-1">
          {displayCountries}
        </p>
        <p className="text-xs text-gray-500">Destinations in dataset</p>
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
    </div>
  );
}

function AllCountries({ collection = 'emigrants', name = 'All Countries' }) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [allData, setAllData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [yearlyTrend, setYearlyTrend] = useState([]);
  const [filteredYearlyTrend, setFilteredYearlyTrend] = useState([]);
  const [uniqueYears, setUniqueYears] = useState([]);
  const [countries, setCountries] = useState([]);

  // Filter states
  const [filters, setFilters] = useState({
    yearStart: null,
    yearEnd: null,
    selectedCountries: []
  });

  const [showFilters, setShowFilters] = useState(false);

  // Load data on mount
  useEffect(() => {
    loadData();
  }, [collection]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, groupedData, trendData] = await Promise.all([
        getCollectionStats(collection),
        getGroupedData(collection),
        getYearlyTrend(collection)
      ]);

      setStats(statsData);
      setAllData(groupedData);
      setFilteredData(groupedData);
      setYearlyTrend(trendData);
      setFilteredYearlyTrend(trendData);
      setCountries(groupedData.map(item => item.name));

      // Extract unique years from stats data
      if (statsData.data && statsData.data.length > 0) {
        const years = [...new Set(statsData.data.map(r => r.year))].sort((a, b) => a - b);
        setUniqueYears(years);
        // Set default year range and select all countries
        if (years.length > 0) {
          setFilters(prev => ({
            ...prev,
            yearStart: years[0],
            yearEnd: years[years.length - 1],
            selectedCountries: groupedData.map(item => item.name)
          }));
        }
      }
    } catch (error) {
      console.error('Error loading country analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  // Apply filters
  useEffect(() => {
    if (!stats || !stats.data) return;

    // Determine the grouping key (location or category)
    const sampleRecord = stats.data[0];
    const groupKey = sampleRecord.location ? 'location' : sampleRecord.category ? 'category' : null;

    if (!groupKey) {
      console.error('No location or category field found in data');
      return;
    }

    // First filter by year range
    let filteredByYear = stats.data;
    if (filters.yearStart && filters.yearEnd) {
      filteredByYear = stats.data.filter(
        item => item.year >= filters.yearStart && item.year <= filters.yearEnd
      );
    }

    // Then filter by selected countries and group
    const grouped = {};
    filteredByYear.forEach(item => {
      const countryName = item[groupKey];
      if (!countryName) return;
      
      const countryStr = String(countryName).trim();
      
      // Only include if country is selected
      if (filters.selectedCountries.includes(countryStr)) {
        if (!grouped[countryStr]) {
          grouped[countryStr] = 0;
        }
        grouped[countryStr] += Number(item.value) || 0;
      }
    });

    // Convert to array and sort
    const groupedArray = Object.entries(grouped)
      .map(([name, value]) => ({ name, value }))
      .filter(item => item.value > 0)
      .sort((a, b) => b.value - a.value);

    setFilteredData(groupedArray);

    // Filter yearly trend data
    if (filters.yearStart && filters.yearEnd) {
      const filteredTrend = yearlyTrend.filter(
        item => item.year >= filters.yearStart && item.year <= filters.yearEnd
      );
      setFilteredYearlyTrend(filteredTrend);
    } else {
      setFilteredYearlyTrend(yearlyTrend);
    }
  }, [filters, stats, yearlyTrend]);

  const handleCountryToggle = (country) => {
    setFilters(prev => {
      const isSelected = prev.selectedCountries.includes(country);
      return {
        ...prev,
        selectedCountries: isSelected
          ? prev.selectedCountries.filter(c => c !== country)
          : [...prev.selectedCountries, country]
      };
    });
  };

  const handleSelectAllCountries = () => {
    setFilters(prev => ({
      ...prev,
      selectedCountries: countries
    }));
  };

  const handleClearAllCountries = () => {
    setFilters(prev => ({
      ...prev,
      selectedCountries: []
    }));
  };

  const handleYearChange = (type, value) => {
    setFilters(prev => ({
      ...prev,
      [type]: value ? parseInt(value) : null
    }));
  };

  const isFiltered = 
    (filters.yearStart !== null && filters.yearStart !== uniqueYears[0]) ||
    (filters.yearEnd !== null && filters.yearEnd !== uniqueYears[uniqueYears.length - 1]) ||
    (filters.selectedCountries.length !== countries.length);

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-md p-12 text-center">
        <Loader2 size={64} className="mx-auto mb-4 text-blue-500 animate-spin" />
        <p className="text-gray-600 text-lg">Loading analytics data...</p>
      </div>
    );
  }

  if (!stats || stats.totalRecords === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
          <Globe size={64} className="mx-auto mb-4 text-gray-300" />
          <p className="text-gray-600 text-lg mb-2">No Data Available</p>
          <p className="text-gray-500 text-sm">Upload CSV files to view analytics for {name}</p>
        </div>
      </div>
    );
  }

  // RANKING: Horizontal Bar Chart (Top 10 Countries)
  const RankingChart = () => (
    <div className="bg-white rounded-xl shadow-md p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="bg-blue-100 p-2 rounded-lg">
          <Globe size={24} className="text-blue-600" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-gray-800">
            Top {Math.min(filteredData.length, 10)} Destination Countries
          </h3>
          <p className="text-sm text-gray-500">Ranked by number of emigrants</p>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={550}>
        <BarChart
          data={filteredData.slice(0, 10)}
          layout="vertical"
          margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
          barCategoryGap="20%"
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis 
            type="number" 
            tick={{ fontSize: 12, fill: '#6b7280' }}
            tickFormatter={(value) => value.toLocaleString()}
          />
          <YAxis 
            dataKey="name" 
            type="category" 
            width={180} 
            fontSize={11}
            tick={{ fill: '#374151' }}
            interval={0}
            tickLine={false}
          />
          <Tooltip 
            formatter={(value) => value.toLocaleString()} 
            contentStyle={{ 
              backgroundColor: '#fff', 
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
            }}
          />
          <Bar 
            dataKey="value" 
            fill="#3B82F6" 
            name="Total Emigrants"
            radius={[0, 8, 8, 0]}
            barSize={35}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );

  // COMPOSITION: Pie Chart (Distribution of Top 8 Countries)
  const CompositionChart = () => {
    const topCountries = filteredData.slice(0, 8);
    const others = {
      name: 'Others',
      value: filteredData.slice(8).reduce((sum, item) => sum + item.value, 0)
    };
    const pieData = others.value > 0 ? [...topCountries, others] : topCountries;

    const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, index, name }) => {
      const RADIAN = Math.PI / 180;
      const radius = outerRadius + 30;
      const x = cx + radius * Math.cos(-midAngle * RADIAN);
      const y = cy + radius * Math.sin(-midAngle * RADIAN);

      const displayName = name.length > 18 ? name.substring(0, 18) + '...' : name;

      return (
        <text
          x={x}
          y={y}
          fill="#374151"
          textAnchor={x > cx ? 'start' : 'end'}
          dominantBaseline="central"
          fontSize="10"
          fontWeight="500"
        >
          {`${displayName} (${(percent * 100).toFixed(1)}%)`}
        </text>
      );
    };

    return (
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-blue-100 p-2 rounded-lg">
            <Globe size={24} className="text-blue-600" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-800">
              Country Distribution
            </h3>
            <p className="text-sm text-gray-500">Top destinations by proportion</p>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={500}>
          <PieChart margin={{ top: 20, right: 80, bottom: 20, left: 80 }}>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              labelLine={{
                stroke: '#94a3b8',
                strokeWidth: 1,
                length: 15
              }}
              label={renderCustomLabel}
              outerRadius={100}
              fill="#8884d8"
              dataKey="value"
              paddingAngle={2}
            >
              {pieData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={COLORS[index % COLORS.length]}
                  stroke="#fff"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip 
              formatter={(value) => value.toLocaleString()}
              contentStyle={{ 
                backgroundColor: '#fff', 
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  };

  // TREND: Line Chart (Year-over-year)
  const TrendChart = () => {
    if (filteredYearlyTrend.length < 2) {
      return null;
    }

    return (
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center gap-3 mb-4">
          <Globe size={24} className="text-blue-500" />
          <h3 className="text-xl font-semibold text-gray-800">
            Emigration Trend (Year-over-Year)
          </h3>
        </div>
        <p className="text-gray-600 mb-4 text-sm">
          Total emigration trend over time
        </p>
        <ResponsiveContainer width="100%" height={350}>
          <LineChart data={filteredYearlyTrend}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="year" />
            <YAxis />
            <Tooltip formatter={(value) => value.toLocaleString()} />
            <Legend />
            <Line
              type="monotone"
              dataKey="value"
              stroke="#3B82F6"
              strokeWidth={2}
              dot={{ fill: '#3B82F6' }}
              name="Total Emigrants"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  };

  // Summary Table - show all filtered countries
  const SummaryTable = () => {
    const total = filteredData.reduce((sum, i) => sum + i.value, 0);
    
    return (
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-blue-100 p-2 rounded-lg">
            <Globe size={24} className="text-blue-600" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-800">
              All Countries Summary
            </h3>
            <p className="text-sm text-gray-500">Complete breakdown of all destinations</p>
          </div>
        </div>
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-blue-50 to-blue-100">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-blue-900 uppercase tracking-wider">
                  Rank
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-blue-900 uppercase tracking-wider">
                  Country
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-blue-900 uppercase tracking-wider">
                  Total Emigrants
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-blue-900 uppercase tracking-wider">
                  Share
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {filteredData.map((item, index) => {
                const percentage = ((item.value / total) * 100).toFixed(2);
                const isTopThree = index < 3;
                
                return (
                  <tr 
                    key={index} 
                    className={`hover:bg-blue-50 transition-colors ${
                      isTopThree ? 'bg-blue-25' : ''
                    }`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
                        index === 0 ? 'bg-yellow-400 text-yellow-900' :
                        index === 1 ? 'bg-gray-300 text-gray-900' :
                        index === 2 ? 'bg-orange-300 text-orange-900' :
                        'bg-gray-100 text-gray-600'
                      } font-bold text-sm`}>
                        {index + 1}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {item.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <span className="text-sm font-semibold text-gray-900">
                        {item.value.toLocaleString()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-gradient-to-r from-blue-400 to-blue-600 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(percentage, 100)}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium text-gray-700 w-14">
                          {percentage}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-gray-800">{name}</h1>
            <p className="text-gray-600 mt-1">Comprehensive Country Analytics</p>
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition"
          >
            <Filter size={20} />
            {showFilters ? 'Hide' : 'Show'} Filters
          </button>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-800">Filters</h3>
              {isFiltered && (
                <button
                  onClick={() => {
                    setFilters({
                      yearStart: uniqueYears[0],
                      yearEnd: uniqueYears[uniqueYears.length - 1],
                      selectedCountries: countries
                    });
                  }}
                  className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
                >
                  <X size={16} />
                  Reset Filters
                </button>
              )}
            </div>

            {/* Year Range Filter */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">Year Range</label>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <label className="block text-xs text-gray-600 mb-1">From</label>
                  <select
                    value={filters.yearStart || ''}
                    onChange={(e) => handleYearChange('yearStart', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {uniqueYears.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
                <div className="text-gray-400 mt-6">—</div>
                <div className="flex-1">
                  <label className="block text-xs text-gray-600 mb-1">To</label>
                  <select
                    value={filters.yearEnd || ''}
                    onChange={(e) => handleYearChange('yearEnd', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {uniqueYears.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Country Filter */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="block text-sm font-medium text-gray-700">Countries to Display</label>
                <div className="flex gap-2">
                  <button
                    onClick={handleSelectAllCountries}
                    className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Select All
                  </button>
                  <button
                    onClick={handleClearAllCountries}
                    className="text-xs text-gray-500 hover:text-gray-700 font-medium"
                  >
                    Clear
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-4 bg-gray-50">
                {countries.map(country => (
                  <label key={country} className="flex items-center gap-2 cursor-pointer hover:bg-white p-2 rounded transition">
                    <input
                      type="checkbox"
                      checked={filters.selectedCountries.includes(country)}
                      onChange={() => handleCountryToggle(country)}
                      className="w-4 h-4 text-blue-500 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">{country}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <StatsCards 
          stats={stats} 
          filteredCount={filteredData.reduce((sum, item) => sum + item.value, 0)}
          filteredCountries={filteredData.length}
        />

        {/* Charts Grid */}
        <div className="space-y-6">
          {/* Row 1: Ranking and Composition */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RankingChart />
            <CompositionChart />
          </div>

          {/* Row 2: Trend */}
          {TrendChart()}

          {/* Row 3: Summary Table */}
          <SummaryTable />
        </div>
      </div>
    </div>
  );
}

export default AllCountries;