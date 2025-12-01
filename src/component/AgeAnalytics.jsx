import React, { useState, useEffect } from 'react';
import { BarChart3, Loader2, TrendingUp, PieChart, GitCompare, Filter, X } from 'lucide-react';
import { getCollectionStats, getGroupedData, getYearlyTrend } from '../services/emigrantsService';
import { 
  BarChart, Bar, LineChart, Line, PieChart as RechartsPie, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  Area, AreaChart
} from 'recharts';

const COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', 
  '#EC4899', '#14B8A6', '#F97316', '#84CC16', '#06B6D4',
  '#EAB308', '#A855F7', '#DC2626', '#65A30D', '#0EA5E9',
  '#7C3AED', '#EA580C', '#059669', '#BE185D', '#4338CA'
];

function StatsCards({ stats, filteredCount, filteredAgeGroups }) {
  const totalEmigrants = filteredCount || stats.totalRecords;
  const displayAgeGroups = filteredAgeGroups || stats.categories;
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-gradient-to-br from-yellow-50 via-yellow-100 to-yellow-50 rounded-xl p-6 shadow-lg border border-yellow-200 hover:shadow-xl transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <p className="text-gray-700 text-sm font-semibold uppercase tracking-wide">Total Emigrants</p>
          <div className="bg-yellow-200 p-2 rounded-lg">
            <BarChart3 size={20} className="text-yellow-600" />
          </div>
        </div>
        <p className="text-4xl font-bold text-yellow-600 mb-1">
          {totalEmigrants.toLocaleString()}
        </p>
        <p className="text-xs text-gray-500">Across all filtered age groups</p>
      </div>
      
      <div className="bg-gradient-to-br from-green-50 via-green-100 to-green-50 rounded-xl p-6 shadow-lg border border-green-200 hover:shadow-xl transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <p className="text-gray-700 text-sm font-semibold uppercase tracking-wide">Age Groups</p>
          <div className="bg-green-200 p-2 rounded-lg">
            <Filter size={20} className="text-green-600" />
          </div>
        </div>
        <p className="text-4xl font-bold text-green-600 mb-1">
          {displayAgeGroups}
        </p>
        <p className="text-xs text-gray-500">Categories in dataset</p>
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

function AgeAnalytics({ collection, name = 'Age Analytics' }) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [allData, setAllData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [yearlyTrend, setYearlyTrend] = useState([]);
  const [filteredYearlyTrend, setFilteredYearlyTrend] = useState([]);
  const [ageByYear, setAgeByYear] = useState([]);
  const [uniqueYears, setUniqueYears] = useState([]);
  const [ageGroups, setAgeGroups] = useState([]);

  // Filter states
  const [filters, setFilters] = useState({
    yearStart: null,
    yearEnd: null,
    selectedAgeGroups: []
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
      setAgeGroups(groupedData.map(item => item.name));

      // Extract unique years from stats data
      if (statsData.data && statsData.data.length > 0) {
        const years = [...new Set(statsData.data.map(r => r.year))].sort((a, b) => a - b);
        setUniqueYears(years);

        // Set default year range and select all age groups
        if (years.length > 0) {
          setFilters(prev => ({
            ...prev,
            yearStart: years[0],
            yearEnd: years[years.length - 1],
            selectedAgeGroups: groupedData.map(item => item.name)
          }));
        }
      }
    } catch (error) {
      console.error('Error loading age analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  // Apply filters
  useEffect(() => {
    if (!stats || !stats.data) return;

    // Determine the grouping key (category or location)
    const sampleRecord = stats.data[0];
    const groupKey = sampleRecord.location ? 'location' : sampleRecord.category ? 'category' : null;

    if (!groupKey) {
      console.error('No category or location field found in data');
      return;
    }

    // First filter by year range
    let filteredByYear = stats.data;
    if (filters.yearStart && filters.yearEnd) {
      filteredByYear = stats.data.filter(
        item => item.year >= filters.yearStart && item.year <= filters.yearEnd
      );
    }

    // Then filter by selected age groups and group
    const grouped = {};
    filteredByYear.forEach(item => {
      const ageGroupName = item[groupKey];
      if (!ageGroupName) return;
      
      const ageGroupStr = String(ageGroupName).trim();
      
      // Only include if age group is selected
      if (filters.selectedAgeGroups.includes(ageGroupStr)) {
        if (!grouped[ageGroupStr]) {
          grouped[ageGroupStr] = 0;
        }
        grouped[ageGroupStr] += Number(item.value) || 0;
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

    // Process age by year for stacked chart
    processAgeByYear(filteredByYear);
  }, [filters, stats, yearlyTrend]);

  const processAgeByYear = (data) => {
    const sampleRecord = data[0];
    if (!sampleRecord) return;
    
    const groupKey = sampleRecord.location ? 'location' : sampleRecord.category ? 'category' : null;
    if (!groupKey) return;

    const yearMap = {};
    
    data.forEach(record => {
      const year = record.year;
      const ageGroup = record[groupKey];
      
      if (!year || !ageGroup) return;
      if (!filters.selectedAgeGroups.includes(String(ageGroup).trim())) return;
      
      if (!yearMap[year]) {
        yearMap[year] = { year };
      }
      
      yearMap[year][ageGroup] = (yearMap[year][ageGroup] || 0) + (Number(record.value) || 0);
    });
    
    const processed = Object.values(yearMap).sort((a, b) => a.year - b.year);
    setAgeByYear(processed);
  };

  const handleAgeGroupToggle = (ageGroup) => {
    setFilters(prev => {
      const isSelected = prev.selectedAgeGroups.includes(ageGroup);
      return {
        ...prev,
        selectedAgeGroups: isSelected
          ? prev.selectedAgeGroups.filter(g => g !== ageGroup)
          : [...prev.selectedAgeGroups, ageGroup]
      };
    });
  };

  const handleSelectAllAgeGroups = () => {
    setFilters(prev => ({
      ...prev,
      selectedAgeGroups: ageGroups
    }));
  };

  const handleClearAllAgeGroups = () => {
    setFilters(prev => ({
      ...prev,
      selectedAgeGroups: []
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
    (filters.selectedAgeGroups.length !== ageGroups.length);

  const getRankStyle = (rank) => {
    switch(rank) {
      case 1:
        return 'bg-yellow-400 text-yellow-900';
      case 2:
        return 'bg-gray-300 text-gray-900';
      case 3:
        return 'bg-orange-300 text-orange-900';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  const renderCustomizedLabel = ({
    cx, cy, midAngle, innerRadius, outerRadius, percent, index, name
  }) => {
    const RADIAN = Math.PI / 180;
    const radius = outerRadius + 30;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    if (percent < 0.02) return null;

    const displayName = name.length > 18 ? name.substring(0, 18) + '...' : name;

    return (
      <text 
        x={x} 
        y={y} 
        fill="#374151"
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central"
        fontSize={10}
        fontWeight="500"
      >
        {`${displayName} (${(percent * 100).toFixed(1)}%)`}
      </text>
    );
  };

  if (loading) {

    // Loading state
    return (
      <div className="bg-white rounded-xl shadow-md p-12 text-center">
        <Loader2 size={64} className="mx-auto mb-4 text-yellow-500 animate-spin" />
        <p className="text-gray-600 text-lg">Loading analytics data...</p>
      </div>
    );
  }

  if (!stats || stats.totalRecords === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
          <BarChart3 size={64} className="mx-auto mb-4 text-gray-300" />
          <p className="text-gray-600 text-lg mb-2">No Data Available</p>
          <p className="text-gray-500 text-sm">Upload CSV files to view analytics for {name}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-gray-800">{name}</h1>
            <p className="text-gray-600 mt-1">Comprehensive Age Group Analytics</p>
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-lg transition"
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
                      selectedAgeGroups: ageGroups
                    });
                  }}
                  className="flex items-center gap-1 text-sm text-yellow-600 hover:text-yellow-700"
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
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500"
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
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500"
                  >
                    {uniqueYears.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Age Group Filter */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="block text-sm font-medium text-gray-700">Age Groups to Display</label>
                <div className="flex gap-2">
                  <button
                    onClick={handleSelectAllAgeGroups}
                    className="text-xs text-yellow-600 hover:text-yellow-700 font-medium"
                  >
                    Select All
                  </button>
                  <button
                    onClick={handleClearAllAgeGroups}
                    className="text-xs text-gray-500 hover:text-gray-700 font-medium"
                  >
                    Clear
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-4 bg-gray-50">
                {ageGroups.map(ageGroup => (
                  <label key={ageGroup} className="flex items-center gap-2 cursor-pointer hover:bg-white p-2 rounded transition">
                    <input
                      type="checkbox"
                      checked={filters.selectedAgeGroups.includes(ageGroup)}
                      onChange={() => handleAgeGroupToggle(ageGroup)}
                      className="w-4 h-4 text-yellow-500 rounded focus:ring-yellow-500"
                    />
                    <span className="text-sm text-gray-700">{ageGroup}</span>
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
          filteredAgeGroups={filteredData.length}
        />

        {/* Charts Grid */}
        <div className="space-y-6">
          {/* Age Distribution Bar Chart */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-yellow-100 p-2 rounded-lg">
                <BarChart3 size={24} className="text-yellow-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-800">
                  Age Distribution of Emigrants
                </h3>
                <p className="text-sm text-gray-500">Distribution across age ranges</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={filteredData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis 
                  dataKey="name" 
                  angle={-45} 
                  textAnchor="end" 
                  height={100}
                  fontSize={11}
                  interval={0}
                />
                <YAxis fontSize={12} />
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
                  fill="#EAB308" 
                  name="Total Emigrants" 
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Age Group Composition Pie Chart */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-green-100 p-2 rounded-lg">
                <PieChart size={24} className="text-green-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-800">
                  Age Group Composition
                </h3>
                <p className="text-sm text-gray-500">Proportional breakdown by age</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={500}>
              <RechartsPie margin={{ top: 20, right: 80, bottom: 20, left: 80 }}>
                <Pie
                  data={filteredData}
                  cx="50%"
                  cy="50%"
                  labelLine={{
                    stroke: '#94a3b8',
                    strokeWidth: 1,
                    length: 15
                  }}
                  label={renderCustomizedLabel}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                  paddingAngle={2}
                >
                  {filteredData.map((entry, index) => (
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
              </RechartsPie>
            </ResponsiveContainer>
          </div>

          {/* Yearly Trend */}
          {filteredYearlyTrend.length > 1 && (
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center gap-3 mb-4">
                <TrendingUp size={24} className="text-purple-500" />
                <h3 className="text-xl font-semibold text-gray-800">
                  Emigration Trend Over Time
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Total emigration patterns across selected age groups
              </p>
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={filteredYearlyTrend}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip formatter={(value) => value.toLocaleString()} />
                  <Legend />
                  <Area 
                    type="monotone" 
                    dataKey="value" 
                    stroke="#8B5CF6" 
                    fillOpacity={1} 
                    fill="url(#colorValue)"
                    name="Total Emigrants"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Age Distribution by Year */}
          {ageByYear.length > 0 && (
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center gap-3 mb-4">
                <GitCompare size={24} className="text-orange-500" />
                <h3 className="text-xl font-semibold text-gray-800">
                  Age Distribution by Year
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Stacked comparison of age groups across years
              </p>
              <ResponsiveContainer width="100%" height={450}>
                <BarChart data={ageByYear}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip formatter={(value, name) => [`${value.toLocaleString()}`, name]} />
                  <Legend wrapperStyle={{ paddingTop: '20px' }} />
                  {filters.selectedAgeGroups.map((ageGroup, index) => (
                    <Bar 
                      key={ageGroup} 
                      dataKey={ageGroup} 
                      stackId="a" 
                      fill={COLORS[index % COLORS.length]}
                      name={ageGroup}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Ranked Table */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-pink-100 p-2 rounded-lg">
                <BarChart3 size={24} className="text-pink-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-800">
                  Age Group Rankings
                </h3>
                <p className="text-sm text-gray-500">Ranked by number of emigrants</p>
              </div>
            </div>
            
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gradient-to-r from-yellow-50 to-yellow-100">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-yellow-900 uppercase tracking-wider">
                      Rank
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-yellow-900 uppercase tracking-wider">
                      Age Group
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-bold text-yellow-900 uppercase tracking-wider">
                      Total Emigrants
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-bold text-yellow-900 uppercase tracking-wider">
                      Share
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {filteredData.map((item, index) => {
                    const total = filteredData.reduce((sum, d) => sum + d.value, 0);
                    const percentage = ((item.value / total) * 100).toFixed(2);
                    const isTopThree = index < 3;
                    
                    return (
                      <tr 
                        key={index} 
                        className={`hover:bg-yellow-50 transition-colors ${
                          isTopThree ? 'bg-yellow-25' : ''
                        }`}
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
                            getRankStyle(index + 1)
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
                                className="bg-gradient-to-r from-yellow-400 to-yellow-600 h-2 rounded-full transition-all duration-500"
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
        </div>
      </div>
    </div>
  );
}

export default AgeAnalytics;