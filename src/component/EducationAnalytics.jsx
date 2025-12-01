import React, { useState, useEffect } from 'react';
import { GraduationCap, Loader2, Filter, X, TrendingUp, Users, BookOpen, Award } from 'lucide-react';
import { getCollectionStats, getGroupedData, getYearlyTrend, getEmigrantDataByYear, getEmigrantDataByCategory } from '../services/emigrantsService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, LineChart, Line, ComposedChart } from 'recharts';
import StatsCards from '../link/StatsCards';

const COLORS = ['#6366F1', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#3B82F6', '#EF4444', '#06B6D4'];

function EducationAnalytics({ collection, name }) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [allData, setAllData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [yearlyData, setYearlyData] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [yearRange, setYearRange] = useState({ min: 0, max: 0 });
  const [availableYears, setAvailableYears] = useState([]);
  const [categories, setCategories] = useState([]);
  
  const [filters, setFilters] = useState({
    minYear: 0,
    maxYear: 0,
    selectedCategories: []
  });

  useEffect(() => {
    loadData();
  }, [collection]);

  useEffect(() => {
    applyFilters();
  }, [yearlyData, filters]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, groupedData, trendData] = await Promise.all([
        getCollectionStats(collection),
        getGroupedData(collection, 50),
        getYearlyTrend(collection)
      ]);

      setStats(statsData);
      
      const dataByYear = {};
      for (const item of groupedData) {
        const categoryYearlyData = await getEmigrantDataByCategory(collection, item.name);
        categoryYearlyData.forEach(entry => {
          if (!dataByYear[entry.year]) {
            dataByYear[entry.year] = {};
          }
          dataByYear[entry.year][item.name] = entry.value;
        });
      }
      
      setYearlyData(dataByYear);
      setAllData(groupedData);

      const cats = groupedData.map(item => item.name);
      setCategories(cats);
      setFilters(prev => ({ ...prev, selectedCategories: cats }));

      if (trendData.length > 0) {
        const years = trendData.map(item => item.year).sort((a, b) => a - b);
        const minYear = Math.min(...years);
        const maxYear = Math.max(...years);
        setYearRange({ min: minYear, max: maxYear });
        setFilters(prev => ({ ...prev, minYear, maxYear }));
        setAvailableYears(years);
      }
    } catch (error) {
      console.error('Error loading education analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    const yearsInRange = availableYears.filter(
      year => year >= filters.minYear && year <= filters.maxYear
    );

    const aggregated = {};
    
    yearsInRange.forEach(year => {
      if (yearlyData[year]) {
        filters.selectedCategories.forEach(category => {
          if (yearlyData[year][category]) {
            if (!aggregated[category]) {
              aggregated[category] = 0;
            }
            aggregated[category] += yearlyData[year][category];
          }
        });
      }
    });

    let filtered = Object.entries(aggregated).map(([name, value]) => ({
      name,
      value
    }));

    filtered.sort((a, b) => b.value - a.value);
    setFilteredData(filtered);
  };

  const resetFilters = () => {
    setFilters({
      minYear: yearRange.min,
      maxYear: yearRange.max,
      selectedCategories: categories
    });
  };

  const toggleCategory = (category) => {
    setFilters(prev => ({
      ...prev,
      selectedCategories: prev.selectedCategories.includes(category)
        ? prev.selectedCategories.filter(c => c !== category)
        : [...prev.selectedCategories, category]
    }));
  };

  const toggleAllCategories = () => {
    setFilters(prev => ({
      ...prev,
      selectedCategories: prev.selectedCategories.length === categories.length ? [] : [...categories]
    }));
  };

  const getStats = () => {
    const total = filteredData.reduce((sum, item) => sum + item.value, 0);
    const count = filteredData.length;
    const avg = count > 0 ? Math.round(total / count) : 0;
    const top = filteredData[0]?.name || 'N/A';

    return { total, count, avg, top };
  };

  const getFilteredStatsForCards = () => {
    const total = filteredData.reduce((sum, item) => sum + item.value, 0);
    return {
      totalRecords: total,
      categories: filters.selectedCategories.length,
      yearRange: `${filters.minYear} - ${filters.maxYear}`
    };
  };

  const getPieData = () => {
    const total = filteredData.reduce((sum, item) => sum + item.value, 0);
    return filteredData.map(item => ({
      name: item.name,
      value: item.value,
      percentage: ((item.value / total) * 100).toFixed(1)
    }));
  };



const getDominantCategory = () => {
  if (!filteredData || filteredData.length === 0) return null;
  
  // Find the category with the highest value
  const dominant = filteredData.reduce((max, item) => 
    item.value > max.value ? item : max
  , filteredData[0]);
  
  // Calculate total for percentage
  const total = filteredData.reduce((sum, item) => sum + item.value, 0);
  
  return {
    name: dominant.name,
    count: dominant.value,
    percentage: ((dominant.value / total) * 100).toFixed(1)
  };
};


  const getRadarData = () => {
    const displayData = filteredData.slice(0, 6);
    const maxValue = Math.max(...displayData.map(d => d.value), 1);
    return displayData.map(item => ({
      name: item.name.substring(0, 12) + (item.name.length > 12 ? '...' : ''),
      value: item.value,
      fullMark: maxValue
    }));
  };

  const getTableData = () => {
    const total = filteredData.reduce((sum, item) => sum + item.value, 0);
    return filteredData.map((item, idx) => ({
      rank: idx + 1,
      name: item.name,
      count: item.value,
      percentage: ((item.value / total) * 100).toFixed(1)
    }));
  };

  const formatYAxis = (value) => {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `${(value / 1000).toFixed(0)}K`;
    }
    return value;
  };

  const calculateYAxisDomain = () => {
    const maxValue = Math.max(...filteredData.map(d => d.value), 0);
    const roundedMax = Math.ceil(maxValue / 100000) * 100000;
    return [0, roundedMax];
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-md p-12 text-center">
        <Loader2 size={64} className="mx-auto mb-4 text-indigo-500 animate-spin" />
        <p className="text-gray-600 text-lg">Loading analytics data...</p>
      </div>
    );
  }

  if (stats?.totalRecords === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
          <GraduationCap size={64} className="mx-auto mb-4 text-gray-300" />
          <p className="text-gray-600 text-lg mb-2">No Data Available</p>
          <p className="text-gray-500 text-sm">Upload CSV files to view analytics for {name}</p>
        </div>
      </div>
    );
  }

  const currentStats = getStats();
  const tableData = getTableData();

  return (
    <div className="space-y-6">
      <StatsCards stats={getFilteredStatsForCards()}
       dominantCategory={getDominantCategory()}
        />

      <div className="flex justify-end">
  <button
    onClick={() => setShowFilters(!showFilters)}
    className={`flex items-center gap-2 px-4 py-2 rounded-lg shadow-md transition-all duration-300 transform 
      ${showFilters 
        ? 'bg-purple-700 scale-105' 
        : 'bg-purple-600 hover:bg-purple-700 scale-100'
      } text-white`}
  >
    <div className="flex items-center gap-3">
      <Filter size={20} className="text-white" />
      <span className="font-semibold text-white">
        {showFilters ? 'Close Filters' : 'Filters'}
      </span>
      {(filters.selectedCategories.length < categories.length || 
        filters.minYear !== yearRange.min || 
        filters.maxYear !== yearRange.max) && (
        <span className="bg-purple-800 text-white text-xs px-2 py-1 rounded-full">
          Active
        </span>
      )}
    </div>
  </button>

        {showFilters && (
          <div className="p-6 border-t bg-gray-50">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Year Range
                </label>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-gray-600">From</label>
                    <select
                      value={filters.minYear}
                      onChange={(e) => setFilters(prev => ({ ...prev, minYear: Number(e.target.value) }))}
                      className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      {availableYears.filter(year => year <= filters.maxYear).map(year => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-gray-600">To</label>
                    <select
                      value={filters.maxYear}
                      onChange={(e) => setFilters(prev => ({ ...prev, maxYear: Number(e.target.value) }))}
                      className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      {availableYears.filter(year => year >= filters.minYear).map(year => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </div>
                  <p className="text-xs text-gray-500">
                    Selected: {filters.minYear} - {filters.maxYear}
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-gray-700">
                    Education Levels ({filters.selectedCategories.length} selected)
                  </label>
                  <button
                    onClick={toggleAllCategories}
                    className="text-xs text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    {filters.selectedCategories.length === categories.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-3 bg-white rounded-lg border border-gray-200">
                  {categories.map((category) => (
                    <button
                      key={category}
                      onClick={() => toggleCategory(category)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                        filters.selectedCategories.includes(category)
                          ? 'bg-indigo-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex gap-3">
              <button
                onClick={resetFilters}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
              >
                Reset
              </button>
              <div className="text-sm text-gray-600 flex items-center">
                Showing {filteredData.length} of {allData.length} categories
              </div>
            </div>
          </div>
        )}
      </div>
   
      {filteredData.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-12 text-center">
          <Filter size={64} className="mx-auto mb-4 text-gray-300" />
          <p className="text-gray-600 text-lg">No data matches your filters</p>
          <button
            onClick={resetFilters}
            className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <React.Fragment>
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center gap-3 mb-4">
              <GraduationCap size={24} className="text-indigo-500" />
              <h3 className="text-xl font-semibold text-gray-800">
                Educational Attainment Distribution
              </h3>
            </div>
            <ResponsiveContainer width="100%" height={400}>
              <ComposedChart data={filteredData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="name"
                  angle={-45}
                  textAnchor="end"
                  height={100}
                  interval={0}
                  tick={{ fontSize: 11 }}
                />
                <YAxis 
                  tickFormatter={formatYAxis} 
                  stroke="#6b7280"
                  domain={calculateYAxisDomain()}
                  allowDataOverflow={false}
                />
                <Tooltip formatter={(value) => value.toLocaleString()} />
                <Legend />
                <Bar
                  dataKey="value"
                  fill="#6366F1"
                  radius={[8, 8, 0, 0]}
                  name="Total Emigrants"
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#10B981"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                  name="Trend Line"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center gap-3 mb-4">
                <GraduationCap size={24} className="text-pink-500" />
                <h3 className="text-xl font-semibold text-gray-800">Education Composition</h3>
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <ResponsiveContainer width="100%" height={350}>
                    <PieChart>
                      <Pie
                        data={getPieData()}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={100}
                        paddingAngle={2}
                      >
                        {getPieData().map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value) => value.toLocaleString()} 
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-48 overflow-y-auto max-h-[350px] pr-2">
                  <div className="space-y-2">
                    {getPieData().map((entry, index) => (
                      <div key={index} className="flex items-start gap-2 text-xs">
                        <div 
                          className="w-3 h-3 rounded-sm flex-shrink-0 mt-0.5"
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        />
                        <div className="flex-1">
                          <div className="font-medium text-gray-800 leading-tight">{entry.name}</div>
                          <div className="text-gray-500">{entry.percentage}%</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center gap-3 mb-4">
                <GraduationCap size={24} className="text-purple-500" />
                <h3 className="text-xl font-semibold text-gray-800">Top 5 Education Level Rankings</h3>
              </div>
              <ResponsiveContainer width="100%" height={350}>
                <RadarChart data={getRadarData()} margin={{ top: 20, right: 30, bottom: 20, left: 30 }}>
                  <PolarGrid stroke="#e5e7eb" />
                  <PolarAngleAxis dataKey="name" stroke="#6b7280" fontSize={10} />
                  <PolarRadiusAxis 
                    stroke="#6b7280" 
                    domain={[0, Math.ceil(Math.max(...getRadarData().map(d => d.value)) / 100000) * 100000]}
                    tickFormatter={formatYAxis}
                  />
                  <Radar name="Emigrants" dataKey="value" stroke="#6366F1" fill="#6366F1" fillOpacity={0.6} />
                  <Tooltip formatter={(value) => value.toLocaleString()} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center gap-3 mb-4">
              <Award size={24} className="text-indigo-500" />
              <h3 className="text-xl font-semibold text-gray-800">Detailed Data</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Rank</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Education Level</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Count</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Percentage</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Visual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {tableData.map((row, idx) => {
                    const isTopThree = idx < 3;
                    
                    return (
                      <tr 
                        key={row.name} 
                        className={`hover:bg-orange-50 transition-colors ${
                          isTopThree ? 'bg-orange-25' : ''
                        }`}
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
                            idx === 0 ? 'bg-yellow-400 text-yellow-900' :
                            idx === 1 ? 'bg-gray-300 text-gray-900' :
                            idx === 2 ? 'bg-orange-300 text-orange-900' :
                            'bg-gray-100 text-gray-600'
                          } font-bold text-sm`}>
                            {idx + 1}
                          </div>
                        </td>
                        <td className={`px-6 py-4 text-sm ${isTopThree ? 'font-semibold text-gray-900' : 'text-gray-900'}`}>
                          {row.name}
                        </td>
                        <td className={`px-6 py-4 text-sm text-right ${isTopThree ? 'font-bold text-gray-900' : 'font-semibold text-gray-900'}`}>
                          {row.count.toLocaleString()}
                        </td>
                        <td className={`px-6 py-4 text-sm text-right ${isTopThree ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>
                          {row.percentage}%
                        </td>
                        <td className="px-6 py-4">
                          <div className="w-full bg-gray-200 rounded-full h-2.5 min-w-[200px]">
                            <div 
                              className={`h-2.5 rounded-full transition-all ${isTopThree ? 'shadow-md' : ''}`}
                              style={{ 
                                width: `${row.percentage}%`,
                                backgroundColor: COLORS[idx % COLORS.length]
                              }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </React.Fragment>
      )}
    </div>
  );
}

export default EducationAnalytics;