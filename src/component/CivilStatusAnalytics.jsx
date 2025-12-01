import React, { useState, useEffect } from 'react';
import { Users, Loader2, Filter, X, TrendingUp, GitCompare } from 'lucide-react';
import { getCollectionStats, getGroupedData, getYearlyTrend } from '../services/emigrantsService';
import { 
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area 
} from 'recharts';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316', '#84CC16'];

function StatsCards({ stats, filteredCount, filteredCategories }) {
  const totalEmigrants = filteredCount || stats.totalRecords;
  const displayCategories = filteredCategories || stats.categories;
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-gradient-to-br from-indigo-50 via-indigo-100 to-indigo-50 rounded-xl p-6 shadow-lg border border-indigo-200 hover:shadow-xl transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <p className="text-gray-700 text-sm font-semibold uppercase tracking-wide">Total Emigrants</p>
          <div className="bg-indigo-200 p-2 rounded-lg">
            <Users size={20} className="text-indigo-600" />
          </div>
        </div>
        <p className="text-4xl font-bold text-indigo-600 mb-1">
          {totalEmigrants.toLocaleString()}
        </p>
        <p className="text-xs text-gray-500">Across all filtered civil statuses</p>
      </div>
      
      <div className="bg-gradient-to-br from-pink-50 via-pink-100 to-pink-50 rounded-xl p-6 shadow-lg border border-pink-200 hover:shadow-xl transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <p className="text-gray-700 text-sm font-semibold uppercase tracking-wide">Civil Statuses</p>
          <div className="bg-pink-200 p-2 rounded-lg">
            <Filter size={20} className="text-pink-600" />
          </div>
        </div>
        <p className="text-4xl font-bold text-pink-600 mb-1">
          {displayCategories}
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

function CivilStatusAnalytics({ collection, name = 'Civil Status Analytics' }) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [allData, setAllData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [yearlyTrend, setYearlyTrend] = useState([]);
  const [filteredYearlyTrend, setFilteredYearlyTrend] = useState([]);
  const [civilByYear, setCivilByYear] = useState([]);
  const [uniqueYears, setUniqueYears] = useState([]);
  const [civilStatuses, setCivilStatuses] = useState([]);

  // Filter states
  const [filters, setFilters] = useState({
    yearStart: null,
    yearEnd: null,
    selectedStatuses: []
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
      setCivilStatuses(groupedData.map(item => item.name));

      // Extract unique years from stats data
      if (statsData.data && statsData.data.length > 0) {
        const years = [...new Set(statsData.data.map(r => r.year))].sort((a, b) => a - b);
        setUniqueYears(years);
        // Set default year range and select all statuses
        if (years.length > 0) {
          setFilters(prev => ({
            ...prev,
            yearStart: years[0],
            yearEnd: years[years.length - 1],
            selectedStatuses: groupedData.map(item => item.name)
          }));
        }
      }
    } catch (error) {
      console.error('Error loading civil status analytics:', error);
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

    // Then filter by selected statuses and group
    const grouped = {};
    filteredByYear.forEach(item => {
      const statusName = item[groupKey];
      if (!statusName) return;
      
      const statusStr = String(statusName).trim();
      
      // Only include if status is selected
      if (filters.selectedStatuses.includes(statusStr)) {
        if (!grouped[statusStr]) {
          grouped[statusStr] = 0;
        }
        grouped[statusStr] += Number(item.value) || 0;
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

    // Process civil status by year for stacked chart
    processCivilByYear(filteredByYear);
  }, [filters, stats, yearlyTrend]);

  const processCivilByYear = (data) => {
    const sampleRecord = data[0];
    if (!sampleRecord) return;
    
    const groupKey = sampleRecord.location ? 'location' : sampleRecord.category ? 'category' : null;
    if (!groupKey) return;

    const yearMap = {};
    
    data.forEach(record => {
      const year = record.year;
      const status = record[groupKey];
      
      if (!year || !status) return;
      if (!filters.selectedStatuses.includes(String(status).trim())) return;
      
      if (!yearMap[year]) {
        yearMap[year] = { year };
      }
      
      yearMap[year][status] = (yearMap[year][status] || 0) + (Number(record.value) || 0);
    });
    
    const processed = Object.values(yearMap).sort((a, b) => a.year - b.year);
    setCivilByYear(processed);
  };

  const handleStatusToggle = (status) => {
    setFilters(prev => {
      const isSelected = prev.selectedStatuses.includes(status);
      return {
        ...prev,
        selectedStatuses: isSelected
          ? prev.selectedStatuses.filter(s => s !== status)
          : [...prev.selectedStatuses, status]
      };
    });
  };

  const handleSelectAllStatuses = () => {
    setFilters(prev => ({
      ...prev,
      selectedStatuses: civilStatuses
    }));
  };

  const handleClearAllStatuses = () => {
    setFilters(prev => ({
      ...prev,
      selectedStatuses: []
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
    (filters.selectedStatuses.length !== civilStatuses.length);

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
    const radius = outerRadius + 40;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    if (percent < 0.03) return null;

    const displayName = name.length > 15 ? name.substring(0, 15) + '...' : name;

    return (
      <text 
        x={x} 
        y={y} 
        fill="#1f2937"
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central"
        fontSize={11}
        fontWeight="600"
      >
        {`${displayName} (${(percent * 100).toFixed(1)}%)`}
      </text>
    );
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-md p-12 text-center">
        <Loader2 size={64} className="mx-auto mb-4 text-indigo-500 animate-spin" />
        <p className="text-gray-600 text-lg">Loading analytics data...</p>
      </div>
    );
  }

  if (!stats || stats.totalRecords === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
          <Users size={64} className="mx-auto mb-4 text-gray-300" />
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
            <p className="text-gray-600 mt-1">Comprehensive Civil Status Analytics</p>
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-2 rounded-lg transition"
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
                      selectedStatuses: civilStatuses
                    });
                  }}
                  className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-700"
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
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {uniqueYears.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Civil Status Filter */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="block text-sm font-medium text-gray-700">Civil Statuses to Display</label>
                <div className="flex gap-2">
                  <button
                    onClick={handleSelectAllStatuses}
                    className="text-xs text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    Select All
                  </button>
                  <button
                    onClick={handleClearAllStatuses}
                    className="text-xs text-gray-500 hover:text-gray-700 font-medium"
                  >
                    Clear
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-4 bg-gray-50">
                {civilStatuses.map(status => (
                  <label key={status} className="flex items-center gap-2 cursor-pointer hover:bg-white p-2 rounded transition">
                    <input
                      type="checkbox"
                      checked={filters.selectedStatuses.includes(status)}
                      onChange={() => handleStatusToggle(status)}
                      className="w-4 h-4 text-indigo-500 rounded focus:ring-indigo-500"
                    />
                    <span className="text-sm text-gray-700">{status}</span>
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
          filteredCategories={filteredData.length}
        />

        {/* Charts Grid */}
        <div className="space-y-6">
          {/* Row 1: Bar Chart and Pie Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Horizontal Bar Chart */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-indigo-100 p-2 rounded-lg">
                  <Users size={24} className="text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-800">
                    Civil Status Rankings
                  </h3>
                  <p className="text-sm text-gray-500">Ranked by number of emigrants</p>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={450}>
                <BarChart
                  data={filteredData}
                  layout="vertical"
                  margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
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
                    width={120} 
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
                    name="Total Emigrants"
                    radius={[0, 8, 8, 0]}
                    barSize={35}
                  >
                    {filteredData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

      {/* Pie Chart */}
<div className="bg-white rounded-xl shadow-md p-8 mt-6">
  <div className="flex items-center gap-3 mb-6">
    <div className="bg-pink-100 p-3 rounded-lg">
      <Users size={26} className="text-pink-600" />
    </div>
    <div>
      <h3 className="text-xl font-bold text-gray-800">
        Civil Status Distribution
      </h3>
      <p className="text-sm text-gray-500">Proportional breakdown</p>
    </div>
  </div>
  <div className="p-4">
    <div style={{ width: '100%', height: '650px', overflow: 'visible' }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={filteredData}
            cx="50%"
            cy="50%"
            outerRadius={120}
            paddingAngle={3}
            dataKey="value"
            labelLine={{
              stroke: '#64748b',
              strokeWidth: 1.5,
              length: 30,
            }}
            label={({ cx, cy, midAngle, outerRadius, name, percent }) => {
              const RADIAN = Math.PI / 180;
              const radius = outerRadius + 50;
              const x = cx + radius * Math.cos(-midAngle * RADIAN);
              const y = cy + radius * Math.sin(-midAngle * RADIAN);
              
              const textAnchor = x > cx ? 'start' : 'end';
              const percentText = percent < 0.01 ? '<0.1%' : `${(percent * 100).toFixed(1)}%`;
              
              // Estimate text width (rough approximation)
              const estimatedWidth = Math.max(name.length, percentText.length + 2) * 7;
              
              // Adjust x position to prevent cutoff
              let adjustedX = x;
              if (x > cx) {
                // Right side - push inward if too far right
                adjustedX = Math.min(x, cx + 180);
              } else {
                // Left side - push inward if too far left
                adjustedX = Math.max(x, cx - 180);
              }
              
              return (
                <g>
                  <text
                    x={adjustedX}
                    y={y - 8}
                    fill="#374151"
                    textAnchor={textAnchor}
                    dominantBaseline="middle"
                    style={{ fontSize: '12px', fontWeight: '600' }}
                  >
                    {name}
                  </text>
                  <text
                    x={adjustedX}
                    y={y + 8}
                    fill="#6b7280"
                    textAnchor={textAnchor}
                    dominantBaseline="middle"
                    style={{ fontSize: '11px', fontWeight: '500' }}
                  >
                    ({percentText})
                  </text>
                </g>
              );
            }}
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
              boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  </div>
</div>
</div>

          {/* Row 2: Yearly Trend */}
          {filteredYearlyTrend.length > 1 && (
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center gap-3 mb-4">
                <TrendingUp size={24} className="text-blue-500" />
                <h3 className="text-xl font-semibold text-gray-800">
                  Emigration Trend Over Time
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Total emigration patterns across selected civil statuses
              </p>
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={filteredYearlyTrend}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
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
                    stroke="#3B82F6" 
                    fillOpacity={1} 
                    fill="url(#colorValue)"
                    name="Total Emigrants"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Row 3: Civil Status by Year */}
          {civilByYear.length > 0 && (
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center gap-3 mb-4">
                <GitCompare size={24} className="text-purple-500" />
                <h3 className="text-xl font-semibold text-gray-800">
                  Civil Status Distribution by Year
                </h3>
              </div>
              <p className="text-gray-600 mb-4 text-sm">
                Stacked comparison of civil statuses across years
              </p>
              <ResponsiveContainer width="100%" height={450}>
                <BarChart data={civilByYear}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip formatter={(value, name) => [`${value.toLocaleString()}`, name]} />
                  <Legend wrapperStyle={{ paddingTop: '20px' }} />
                  {filters.selectedStatuses.map((status, index) => (
                    <Bar 
                      key={status} 
                      dataKey={status} 
                      stackId="a" 
                      fill={COLORS[index % COLORS.length]}
                      name={status}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Row 4: Summary Table */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-indigo-100 p-2 rounded-lg">
                <Users size={24} className="text-indigo-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-800">
                  All Civil Statuses Summary
                </h3>
                <p className="text-sm text-gray-500">Complete breakdown of all statuses</p>
              </div>
            </div>
            
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gradient-to-r from-indigo-50 to-indigo-100">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-indigo-900 uppercase tracking-wider">
                      Rank
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-indigo-900 uppercase tracking-wider">
                      Civil Status
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-bold text-indigo-900 uppercase tracking-wider">
                      Total Emigrants
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-bold text-indigo-900 uppercase tracking-wider">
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
                        className={`hover:bg-indigo-50 transition-colors ${
                          isTopThree ? 'bg-indigo-25' : ''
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
                                className="bg-gradient-to-r from-indigo-400 to-indigo-600 h-2 rounded-full transition-all duration-500"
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

export default CivilStatusAnalytics;