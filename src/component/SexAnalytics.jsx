import React, { useState, useEffect } from 'react';
import { PieChart, Loader2, Users, TrendingUp, Calendar, Filter, BarChart3, X, ChevronDown, ChevronUp } from 'lucide-react';
import { getCollectionStats, getGroupedData, getYearlyTrend } from '../services/emigrantsService';
import { PieChart as RechartsPie, Pie, Cell, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area, LineChart, Line } from 'recharts';
import StatsCards from '../link/StatsCards';

const COLORS = ['#EC4899', '#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444'];

function SexAnalytics({ collection, name }) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [yearlyData, setYearlyData] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  
  // Filters
  const [startYear, setStartYear] = useState('');
  const [endYear, setEndYear] = useState('');
  const [selectedGenders, setSelectedGenders] = useState([]);
  const [availableYears, setAvailableYears] = useState([]);
  const [availableGenders, setAvailableGenders] = useState([]);

  useEffect(() => {
    loadData();
  }, [collection]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, groupedData, yearlyTrend] = await Promise.all([
        getCollectionStats(collection),
        getGroupedData(collection, 10),
        getYearlyTrend(collection)
      ]);
      
      setStats(statsData);
      setChartData(groupedData);
      setYearlyData(yearlyTrend);

      // Extract available years and genders
      if (yearlyTrend.length > 0) {
        const years = yearlyTrend.map(d => d.year).sort((a, b) => a - b);
        setAvailableYears(years);
        setStartYear(years[0]);
        setEndYear(years[years.length - 1]);
      }

      if (groupedData.length > 0) {
        const genders = groupedData.map(d => d.name);
        setAvailableGenders(genders);
        setSelectedGenders(genders);
      }
    } catch (error) {
      console.error('Error loading sex analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  // Apply filters
  const filteredYearlyData = yearlyData.filter(
    d => d.year >= parseInt(startYear) && d.year <= parseInt(endYear)
  );

  const filteredChartData = chartData
    .filter(d => selectedGenders.includes(d.name))
    .map(item => {
      // Recalculate totals based on filtered years
      const total = filteredYearlyData.reduce((sum, year) => {
        return sum + (year[item.name] || 0);
      }, 0);
      return { ...item, value: total };
    });

  // Calculate metrics
  const calculateMetrics = () => {
    if (!filteredChartData || filteredChartData.length === 0) return null;
    
    const total = filteredChartData.reduce((sum, item) => sum + item.value, 0);
    const metrics = filteredChartData.map(item => ({
      ...item,
      percentage: ((item.value / total) * 100).toFixed(1)
    }));

    const male = filteredChartData.find(d => d.name.toLowerCase().includes('male') && !d.name.toLowerCase().includes('female'));
    const female = filteredChartData.find(d => d.name.toLowerCase().includes('female'));
    
    let ratio = null;
    if (male && female && female.value > 0) {
      ratio = (male.value / female.value).toFixed(2);
    }

    // Find dominant category
    const dominant = metrics.reduce((max, item) => 
      item.value > max.value ? item : max
    , metrics[0]);

    return { metrics, total, ratio, dominant };
  };

  // Calculate gender ratio over time
  const ratioOverTime = filteredYearlyData.map(d => {
    const male = d.Male || 0;
    const female = d.Female || 0;
    return {
      year: d.year,
      ratio: female > 0 ? (male / female).toFixed(2) : 0,
      total: d.value || (male + female)
    };
  });

  const metricsData = calculateMetrics();

  const toggleGender = (gender) => {
    setSelectedGenders(prev => 
      prev.includes(gender) 
        ? prev.filter(g => g !== gender)
        : [...prev, gender]
    );
  };

  const resetFilters = () => {
    if (availableYears.length > 0) {
      setStartYear(availableYears[0]);
      setEndYear(availableYears[availableYears.length - 1]);
    }
    setSelectedGenders(availableGenders);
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
          <PieChart size={64} className="mx-auto mb-4 text-gray-300" />
          <p className="text-gray-600 text-lg mb-2">No Data Available</p>
          <p className="text-gray-500 text-sm">Upload CSV files to view analytics for {name}</p>
        </div>
      </div>
    );
  }

  // Prepare data for StatsCards
  const dominantCategory = metricsData?.dominant ? {
    name: metricsData.dominant.name,
    count: metricsData.dominant.value,
    percentage: metricsData.dominant.percentage
  } : null;

  return (
    <div className="space-y-6">
      {/* Filter Toggle Button */}
      <div className="flex justify-end">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-2 px-6 py-3 rounded-lg font-medium text-white shadow-lg hover:shadow-xl transition-all bg-gradient-to-r from-pink-500 to-blue-500 hover:from-pink-600 hover:to-blue-600"
        >
          <Filter size={20} />
          <span>{showFilters ? 'Hide Filters' : 'Show Filters'}</span>
          {showFilters ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </button>
      </div>

      {/* Collapsible Filters Section */}
      {showFilters && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Filter size={20} className="text-blue-600" />
              <h3 className="text-lg font-semibold text-gray-800">Filters</h3>
            </div>
            <button
              onClick={resetFilters}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <X size={16} />
              Reset
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Year Range Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Year Range
              </label>
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <label className="block text-xs text-gray-500 mb-1">From</label>
                  <select
                    value={startYear}
                    onChange={(e) => setStartYear(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {availableYears.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
                <span className="text-gray-400 mt-6">→</span>
                <div className="flex-1">
                  <label className="block text-xs text-gray-500 mb-1">To</label>
                  <select
                    value={endYear}
                    onChange={(e) => setEndYear(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {availableYears.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Gender Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Gender Categories
              </label>
              <div className="flex flex-wrap gap-2">
                {availableGenders.map((gender, idx) => (
                  <button
                    key={gender}
                    onClick={() => toggleGender(gender)}
                    className={`px-4 py-2 rounded-lg font-medium transition-all ${
                      selectedGenders.includes(gender)
                        ? 'text-white shadow-md'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                    style={{
                      backgroundColor: selectedGenders.includes(gender) ? COLORS[idx % COLORS.length] : undefined
                    }}
                  >
                    {gender}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <StatsCards 
        stats={stats} 
        filteredTotal={metricsData?.total}
        dominantCategory={dominantCategory}
      />

      {/* Gender Ratio Cards */}
      {metricsData && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {metricsData.metrics.map((item, index) => {
            const colorIndex = availableGenders.indexOf(item.name);
            return (
              <div key={index} className="bg-white rounded-xl shadow-md p-6 border-l-4" style={{ borderLeftColor: COLORS[colorIndex % COLORS.length] }}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Users size={20} className="text-gray-600" />
                    <h4 className="text-sm font-medium text-gray-600">{item.name}</h4>
                  </div>
                  <span className="text-2xl font-bold" style={{ color: COLORS[colorIndex % COLORS.length] }}>
                    {item.percentage}%
                  </span>
                </div>
                <p className="text-3xl font-bold text-gray-800">{item.value.toLocaleString()}</p>
                <div className="mt-3 bg-gray-100 rounded-full h-2 overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-500"
                    style={{ 
                      width: `${item.percentage}%`,
                      backgroundColor: COLORS[colorIndex % COLORS.length]
                    }}
                  />
                </div>
              </div>
            );
          })}
          
          {/* Gender Ratio Card */}
          {metricsData?.ratio && (
            <div className="bg-gradient-to-r from-pink-50 to-blue-50 rounded-xl shadow-md p-6 border border-gray-200">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp size={20} className="text-purple-600" />
                <h4 className="text-sm font-medium text-gray-600">Gender Ratio</h4>
              </div>
              <p className="text-3xl font-bold text-purple-600">{metricsData.ratio}</p>
              <p className="text-sm text-gray-600 mt-1">males per female</p>
            </div>
          )}
        </div>
      )}

      {/* Stacked Area Chart */}
      {filteredYearlyData.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center gap-3 mb-4">
            <BarChart3 size={24} className="text-blue-500" />
            <h3 className="text-xl font-semibold text-gray-800">
              Gender Composition Over Time
            </h3>
          </div>
          <p className="text-gray-600 mb-4 text-sm">
            Stacked view showing how gender distribution changes over time
          </p>
          <ResponsiveContainer width="100%" height={400}>
            <AreaChart 
              data={filteredYearlyData}
              margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis 
                dataKey="year" 
                style={{ fontSize: '12px' }}
              />
              <YAxis 
                tickFormatter={(value) => value.toLocaleString()}
                style={{ fontSize: '12px' }}
              />
              <Tooltip 
                formatter={(value) => value.toLocaleString()}
                contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
              />
              <Legend iconType="circle" />
              {[...selectedGenders].reverse().map((gender) => {
                const colorIndex = availableGenders.indexOf(gender);
                return (
                  <Area 
                    key={gender}
                    type="monotone" 
                    dataKey={gender}
                    stackId="1"
                    stroke={COLORS[colorIndex % COLORS.length]} 
                    fill={COLORS[colorIndex % COLORS.length]}
                    fillOpacity={0.8}
                  />
                );
              })}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gender Ratio Trend Line */}
        {ratioOverTime.length > 0 && ratioOverTime.some(d => d.ratio > 0) && (
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center gap-3 mb-4">
              <TrendingUp size={24} className="text-purple-500" />
              <h3 className="text-xl font-semibold text-gray-800">
                Gender Ratio Trend
              </h3>
            </div>
            <p className="text-gray-600 mb-4 text-sm">
              Male-to-female ratio evolution (males per female)
            </p>
            <ResponsiveContainer width="100%" height={350}>
              <LineChart 
                data={ratioOverTime}
                margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis 
                  dataKey="year" 
                  style={{ fontSize: '12px' }}
                />
                <YAxis 
                  style={{ fontSize: '12px' }}
                  label={{ value: 'Ratio', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip 
                  formatter={(value) => [parseFloat(value).toFixed(2), 'Ratio']}
                  labelFormatter={(label) => `Year: ${label}`}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="ratio" 
                  stroke="#8B5CF6" 
                  strokeWidth={3}
                  dot={{ fill: '#8B5CF6', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Horizontal Bar Chart */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center gap-3 mb-4">
            <Users size={24} className="text-green-500" />
            <h3 className="text-xl font-semibold text-gray-800">
              Gender Ranking
            </h3>
          </div>
          <p className="text-gray-600 mb-4 text-sm">
            Comparative magnitude by gender category (filtered period)
          </p>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart 
              data={[...filteredChartData].sort((a, b) => b.value - a.value)}
              layout="vertical"
              margin={{ top: 20, right: 30, left: 80, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis 
                type="number"
                tickFormatter={(value) => value.toLocaleString()}
              />
              <YAxis 
                dataKey="name" 
                type="category" 
                width={100}
                style={{ fontSize: '14px', fontWeight: 500 }}
              />
              <Tooltip 
                formatter={(value) => value.toLocaleString()}
                contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
              />
              <Bar 
                dataKey="value" 
                name="Total Emigrants"
                radius={[0, 8, 8, 0]}
                barSize={40}
              >
                {filteredChartData.map((entry, index) => {
                  const colorIndex = availableGenders.indexOf(entry.name);
                  return (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={COLORS[colorIndex % COLORS.length]} 
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Year-over-Year Grouped Bar Chart */}
      {filteredYearlyData.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center gap-3 mb-4">
            <Calendar size={24} className="text-orange-500" />
            <h3 className="text-xl font-semibold text-gray-800">
              Year-over-Year Comparison
            </h3>
          </div>
          <p className="text-gray-600 mb-4 text-sm">
            Side-by-side comparison of gender distribution across years
          </p>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart 
              data={filteredYearlyData}
              margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="year" />
              <YAxis tickFormatter={(value) => value.toLocaleString()} />
              <Tooltip 
                formatter={(value) => value.toLocaleString()}
                contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
              />
              <Legend iconType="circle" />
              {selectedGenders.map((gender) => {
                const colorIndex = availableGenders.indexOf(gender);
                return (
                  <Bar 
                    key={gender}
                    dataKey={gender} 
                    fill={COLORS[colorIndex % COLORS.length]} 
                    radius={[4, 4, 0, 0]} 
                  />
                );
              })}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export default SexAnalytics;