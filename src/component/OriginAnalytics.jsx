import React, { useState, useEffect } from 'react';
import { MapPin, Loader2, TrendingUp, Users, Globe, Filter, X, Award } from 'lucide-react';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import * as d3 from 'd3-geo';
import { getCollectionStats, getGroupedData, getYearlyTrend } from '../services/emigrantsService';

const normalizeRegionName = (name) => {
  if (!name) return '';
  
  const cleaned = name.trim().toUpperCase().replace(/\s+/g, ' ');

  const mappings = {
    'NATIONAL CAPITAL REGION (NCR)': 'NCR',
    'NATIONAL CAPITAL REGION': 'NCR',
    'NCR': 'NCR',
    'REGION I - ILOCOS REGION': 'Region I',
    'REGION I - ILOCOS': 'Region I',
    'REGION I': 'Region I',
    'ILOCOS REGION': 'Region I',
    'ILOCOS REGION (REGION I)': 'Region I',
    'ILOCOS': 'Region I',
    'REGION II - CAGAYAN VALLEY': 'Region II',
    'REGION II': 'Region II',
    'CAGAYAN VALLEY': 'Region II',
    'CAGAYAN VALLEY (REGION II)': 'Region II',
    'REGION III - CENTRAL LUZON': 'Region III',
    'REGION III': 'Region III',
    'CENTRAL LUZON': 'Region III',
    'CENTRAL LUZON (REGION III)': 'Region III',
    'REGION IV A - CALABARZON': 'Region IV-A',
    'REGION IV-A': 'Region IV-A',
    'REGION IV-A - CALABARZON': 'Region IV-A',
    'REGION IVA': 'Region IV-A',
    'CALABARZON': 'Region IV-A',
    'CALABARZON (REGION IV-A)': 'Region IV-A',
    'REGION IV B - MIMAROPA': 'Region IV-B',
    'REGION IV-B': 'Region IV-B',
    'REGION IV-B - MIMAROPA': 'Region IV-B',
    'REGION IVB': 'Region IV-B',
    'REGION 4B': 'Region IV-B',
    'MIMAROPA': 'Region IV-B',
    'MIMAROPA REGION': 'Region IV-B',
    'MIMAROPA (MIMAROPA REGION)': 'Region IV-B',
    'MIMAROPA (REGION IV-B)': 'Region IV-B',
    'REGION V - BICOL REGION': 'Region V',
    'REGION V - BICOL': 'Region V',
    'REGION V': 'Region V',
    'BICOL REGION': 'Region V',
    'BICOL REGION (REGION V)': 'Region V',
    'BICOL': 'Region V',
    'REGION VI - WESTERN VISAYAS': 'Region VI',
    'REGION VI': 'Region VI',
    'WESTERN VISAYAS': 'Region VI',
    'WESTERN VISAYAS (REGION VI)': 'Region VI',
    'REGION VII - CENTRAL VISAYAS': 'Region VII',
    'REGION VII': 'Region VII',
    'CENTRAL VISAYAS': 'Region VII',
    'CENTRAL VISAYAS (REGION VII)': 'Region VII',
    'REGION VIII - EASTERN VISAYAS': 'Region VIII',
    'REGION VIII': 'Region VIII',
    'EASTERN VISAYAS': 'Region VIII',
    'EASTERN VISAYAS (REGION VIII)': 'Region VIII',
    'REGION IX - ZAMBOANGA PENINSULA': 'Region IX',
    'REGION IX': 'Region IX',
    'ZAMBOANGA PENINSULA': 'Region IX',
    'ZAMBOANGA PENINSULA (REGION IX)': 'Region IX',
    'REGION X - NORTHERN MINDANAO': 'Region X',
    'REGION X': 'Region X',
    'NORTHERN MINDANAO': 'Region X',
    'NORTHERN MINDANAO (REGION X)': 'Region X',
    'REGION XI - DAVAO REGION': 'Region XI',
    'REGION XI - DAVAO': 'Region XI',
    'REGION XI': 'Region XI',
    'DAVAO REGION': 'Region XI',
    'DAVAO REGION (REGION XI)': 'Region XI',
    'DAVAO': 'Region XI',
    'REGION XII - SOCCSKSARGEN': 'Region XII',
    'REGION XII': 'Region XII',
    'SOCCSKSARGEN': 'Region XII',
    'SOCCSKSARGEN (REGION XII)': 'Region XII',
    'REGION XIII - CARAGA': 'Region XIII',
    'REGION XIII': 'Region XIII',
    'CARAGA': 'Region XIII',
    'CARAGA (REGION XIII)': 'Region XIII',
    'AUTONOMOUS REGION IN MUSLIM MINDANAO (ARMM)': 'ARMM',
    'AUTONOMOUS REGION IN MUSLIM MINDANAO': 'ARMM',
    'BANGSAMORO AUTONOMOUS REGION IN MUSLIM MINDANAO (BARMM)': 'ARMM',
    'BANGSAMORO AUTONOMOUS REGION IN MUSLIM MINDANAO': 'ARMM',
    'BARMM': 'ARMM',
    'ARMM': 'ARMM',
    'CORDILLERA ADMINISTRATIVE REGION (CAR)': 'CAR',
    'CORDILLERA ADMINISTRATIVE REGION': 'CAR',
    'CAR': 'CAR',
    'CORDILLERA': 'CAR'
  };
  
  return mappings[cleaned] || cleaned;
};

const ALL_REGIONS = [
  'NCR', 'CAR', 'Region I', 'Region II', 'Region III', 'Region IV-A',
  'Region IV-B', 'Region V', 'Region VI', 'Region VII', 'Region VIII',
  'Region IX', 'Region X', 'Region XI', 'Region XII', 'Region XIII', 'ARMM'
];

const REGION_DISPLAY_NAMES = {
  'NCR': 'National Capital Region (NCR)',
  'CAR': 'Cordillera Administrative Region (CAR)',
  'Region I': 'Region I - Ilocos',
  'Region II': 'Region II - Cagayan Valley',
  'Region III': 'Region III - Central Luzon',
  'Region IV-A': 'Region IV-A - CALABARZON',
  'Region IV-B': 'Region IV-B - MIMAROPA',
  'Region V': 'Region V - Bicol',
  'Region VI': 'Region VI - Western Visayas',
  'Region VII': 'Region VII - Central Visayas',
  'Region VIII': 'Region VIII - Eastern Visayas',
  'Region IX': 'Region IX - Zamboanga Peninsula',
  'Region X': 'Region X - Northern Mindanao',
  'Region XI': 'Region XI - Davao',
  'Region XII': 'Region XII - SOCCSKSARGEN',
  'Region XIII': 'Region XIII - Caraga',
  'ARMM': 'Bangsamoro Autonomous Region in Muslim Mindanao (BARMM)'
};

const ChoroplethMap = ({ data }) => {
    const [geoData, setGeoData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedRegion, setSelectedRegion] = useState(null);

    useEffect(() => {
        fetch('/data/philippines-regions.geojson')
            .then(res => {
                if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
                return res.json();
            })
            .then(json => {
                const validFeatures = json.features.filter(feature => {
                    if (!feature.geometry || !feature.geometry.coordinates) return false;
                    if (Array.isArray(feature.geometry.coordinates) && feature.geometry.coordinates.length === 0) return false;
                    return true;
                });
                
                if (validFeatures.length === 0) {
                    setError('No valid features found');
                    setLoading(false);
                    return;
                }
                
                setGeoData({...json, features: validFeatures});
                setLoading(false);
            })
            .catch(err => {
                setError(err.message);
                setLoading(false);
            });
    }, []);

    if (loading) return <div className="text-center py-8"><Loader2 className="animate-spin mx-auto" /></div>;
    if (error) return <p className="text-center text-red-500 py-8">Error loading map: {error}</p>;
    if (!geoData || data.length === 0) return <p className="text-center text-gray-500 py-8">No data available</p>;

    const dataMap = new Map(data.map(item => [item.name, item.value]));
    const maxValue = Math.max(...data.map(d => d.value), 1);

    const getColor = (normalizedRegionName) => {
        const value = dataMap.get(normalizedRegionName) || 0;
        if (value === 0) return '#E5E7EB';

        const intensity = value / maxValue;
        if (intensity >= 0.8) return '#ed3030ff';
        if (intensity >= 0.65) return '#ff7e38ff';
        if (intensity >= 0.5) return '#e37b43ff';
        if (intensity >= 0.35) return '#ebc942ff';
        if (intensity >= 0.2) return '#22C55E';
        if (intensity >= 0.1) return '#63ce32ff';
        return '#78a6dfff';
    };

    const projection = d3.geoMercator().fitSize([600, 800], geoData);
    const pathGenerator = d3.geoPath().projection(projection);

    return (
        <div className="w-full flex gap-4 p-4">
            <div className="flex-1 min-w-0">
                <div className="flex justify-center">
                    <svg viewBox="0 0 600 850" className="w-full max-w-2xl border border-gray-200 rounded-lg bg-gradient-to-br from-blue-50 to-indigo-50">
                        <text x="300" y="30" textAnchor="middle" className="text-lg font-bold fill-gray-800">
                            Philippines Regional Heat Map
                        </text>
                        
                        <g transform="translate(0, 40)">
                            {geoData.features.map((feature, index) => {
                                const designation = feature.properties.designation || '';
                                const geoRegionName = feature.properties.REGION_NAME || 
                                                     feature.properties.name || 
                                                     feature.properties.NAME ||
                                                     feature.properties.region || '';
                                
                                let normalized = normalizeRegionName(designation);
                                if (!normalized || !dataMap.has(normalized)) {
                                    normalized = normalizeRegionName(geoRegionName);
                                }
                                
                                const displayName = REGION_DISPLAY_NAMES[normalized] || normalized;
                                const color = getColor(normalized);
                                const value = dataMap.get(normalized) || 0;
                                const path = pathGenerator(feature);
                                const isSelected = selectedRegion === normalized;
                                
                                if (!path || isSelected) return null;
                                
                                return (
                                    <path
                                        key={index}
                                        d={path}
                                        fill={color}
                                        stroke="#031644ff"
                                        strokeWidth="1.5"
                                        className="hover:opacity-80 transition-opacity cursor-pointer"
                                        onClick={() => setSelectedRegion(normalized)}
                                    >
                                        <title>{`${displayName}: ${value.toLocaleString()} emigrants`}</title>
                                    </path>
                                );
                            })}
                            
                            {geoData.features.map((feature, index) => {
                                const designation = feature.properties.designation || '';
                                const geoRegionName = feature.properties.REGION_NAME || 
                                                     feature.properties.name || 
                                                     feature.properties.NAME ||
                                                     feature.properties.region || '';
                                
                                let normalized = normalizeRegionName(designation);
                                if (!normalized || !dataMap.has(normalized)) {
                                    normalized = normalizeRegionName(geoRegionName);
                                }
                                
                                const displayName = REGION_DISPLAY_NAMES[normalized] || normalized;
                                const color = getColor(normalized);
                                const value = dataMap.get(normalized) || 0;
                                const path = pathGenerator(feature);
                                const isSelected = selectedRegion === normalized;
                                
                                if (!path || !isSelected) return null;
                                
                                return (
                                    <path
                                        key={`selected-${index}`}
                                        d={path}
                                        fill={color}
                                        stroke="#b41c1cff"
                                        strokeWidth="1.5"
                                        className="cursor-pointer"
                                        onClick={() => setSelectedRegion(null)}
                                        style={{ 
                                            filter: 'drop-shadow(0 0 6px rgba(179, 27, 27, 5))',
                                        }}
                                    >
                                        <title>{`${displayName}: ${value.toLocaleString()} emigrants`}</title>
                                    </path>
                                );
                            })}
                        </g>
                    </svg>
                </div>
            </div>

            <div className="w-72 flex flex-col gap-4 flex-shrink-0">
                {selectedRegion && (
                    <div className="p-4 bg-blue-50 border-l-4 border-blue-500 rounded-lg">
                        <h4 className="font-bold text-gray-800 mb-1">
                            {REGION_DISPLAY_NAMES[selectedRegion] || selectedRegion}
                        </h4>
                        <p className="text-2xl font-bold text-blue-600">
                            {(dataMap.get(selectedRegion) || 0).toLocaleString()}
                        </p>
                        <p className="text-sm text-gray-600">Total Emigrants</p>
                        <button 
                            onClick={() => setSelectedRegion(null)}
                            className="mt-2 text-xs text-blue-600 hover:text-blue-800 underline"
                        >
                            Clear Selection
                        </button>
                    </div>
                )}

                <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="font-semibold mb-2 text-sm">Population Scale</p>
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                            <span className="w-4 h-4 border border-gray-300" style={{ backgroundColor: "#ed3030ff" }}></span>
                            <span className="text-xs">Very High (80%+)</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-4 h-4 border border-gray-300" style={{ backgroundColor: "#ff7e38ff" }}></span>
                            <span className="text-xs">High (65-80%)</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-4 h-4 border border-gray-300" style={{ backgroundColor: "#e37b43ff" }}></span>
                            <span className="text-xs">Medium-High (50-65%)</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-4 h-4 border border-gray-300" style={{ backgroundColor: "#ebc942ff" }}></span>
                            <span className="text-xs">Medium (35-50%)</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-4 h-4 border border-gray-300" style={{ backgroundColor: "#22C55E" }}></span>
                            <span className="text-xs">Medium-Low (20-35%)</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-4 h-4 border border-gray-300" style={{ backgroundColor: "#63ce32ff" }}></span>
                            <span className="text-xs">Low (10-20%)</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-4 h-4 border border-gray-300" style={{ backgroundColor: "#78a6dfff" }}></span>
                            <span className="text-xs">Very Low (&lt;10%)</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-4 h-4 border border-gray-300" style={{ backgroundColor: "#E5E7EB" }}></span>
                            <span className="text-xs">No Data</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

function OriginAnalytics({ collection, name }) {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState(null);
    const [allData, setAllData] = useState([]);
    const [allTrendData, setAllTrendData] = useState([]);
    const [filteredData, setFilteredData] = useState([]);
    const [filteredTrendData, setFilteredTrendData] = useState([]);
    const [availableYears, setAvailableYears] = useState([]);
    
    const [showFilters, setShowFilters] = useState(false);
    const [selectedRegions, setSelectedRegions] = useState([]);
    const [yearRange, setYearRange] = useState({ start: 1981, end: 2020 });
    const [tempFilters, setTempFilters] = useState({
        regions: [],
        yearStart: 1981,
        yearEnd: 2020
    });

    useEffect(() => {
        loadData();
    }, [collection]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [statsData, groupedDataResponse, trendDataResponse] = await Promise.all([
                getCollectionStats(collection),
                getGroupedData(collection, 20),
                getYearlyTrend(collection)
            ]);

            const cleanedData = groupedDataResponse.map((item, index) => {
                const originalName = String(item.name);
                const normalized = normalizeRegionName(originalName);
                return {
                    id: `item-${index}`,
                    name: normalized,
                    value: Number(item.value) || 0
                };
            }).filter(item => item.value > 0);
            
            const years = trendDataResponse.map(d => d.year).sort((a, b) => a - b);
            const minYear = Math.min(...years);
            const maxYear = Math.max(...years);
            
            setAllData(cleanedData);
            setFilteredData(cleanedData);
            setAllTrendData(trendDataResponse);
            setFilteredTrendData(trendDataResponse);
            setStats(statsData);
            setAvailableYears(years);
            setTempFilters({
                regions: [],
                yearStart: minYear,
                yearEnd: maxYear
            });
            setYearRange({
                start: minYear,
                end: maxYear
            });
            
        } catch (error) {
            console.error('Error loading analytics:', error);
            setStats({ totalRecords: 0, categories: 0, yearRange: '-', data: [] });
        } finally {
            setLoading(false);
        }
    };

    const toggleRegion = (region) => {
        setTempFilters(prev => {
            const newRegions = prev.regions.includes(region)
                ? prev.regions.filter(r => r !== region)
                : [...prev.regions, region];
            return { ...prev, regions: newRegions };
        });
    };

  const applyFilters = async () => {
    setSelectedRegions(tempFilters.regions);
    setYearRange({ start: tempFilters.yearStart, end: tempFilters.yearEnd });
    setLoading(true);

    try {
        // Fetch data filtered by year range
        const groupedDataResponse = await getGroupedData(
            collection, 
            20, 
            tempFilters.yearStart, 
            tempFilters.yearEnd
        );

        const cleanedData = groupedDataResponse.map((item, index) => {
            const originalName = String(item.name);
            const normalized = normalizeRegionName(originalName);
            return {
                id: `item-${index}`,
                name: normalized,
                value: Number(item.value) || 0
            };
        }).filter(item => item.value > 0);

        let filtered = cleanedData;

        // Apply region filter if any selected
        if (tempFilters.regions.length > 0) {
            filtered = filtered.filter(item => tempFilters.regions.includes(item.name));
        }

        // Filter trend data - IMPORTANT: Must also be filtered by year AND region
        let filteredTrend = allTrendData.filter(item => 
            item.year >= tempFilters.yearStart && item.year <= tempFilters.yearEnd
        );

        // If regions are selected, filter trend data by region too
        if (tempFilters.regions.length > 0) {
            filteredTrend = filteredTrend.map(item => ({
                ...item,
   
            }));
        }

        setFilteredData(filtered);
        setFilteredTrendData(filteredTrend);
    } catch (error) {
        console.error('Error applying filters:', error);
    } finally {
        setLoading(false);
        setShowFilters(false);
    }
};

const resetFilters = () => {
    const minYear = Math.min(...availableYears);
    const maxYear = Math.max(...availableYears);
    
    setTempFilters({
        regions: [],
        yearStart: minYear,
        yearEnd: maxYear
    });
    setSelectedRegions([]);
    setYearRange({ start: minYear, end: maxYear });
    setFilteredData(allData);
    setFilteredTrendData(allTrendData);
    setShowFilters(false);
};

    const getDominantCategory = () => {
        if (!filteredData || filteredData.length === 0) return null;
        
        const dominant = filteredData.reduce((max, item) => 
            item.value > max.value ? item : max
        , filteredData[0]);
        
        const total = filteredData.reduce((sum, item) => sum + item.value, 0);
        
        return {
            name: REGION_DISPLAY_NAMES[dominant.name] || dominant.name,
            count: dominant.value,
            percentage: ((dominant.value / total) * 100).toFixed(1)
        };
    };

    const getFilteredStatsForCards = () => {
        const total = filteredData.reduce((sum, item) => sum + item.value, 0);
        return {
            totalRecords: total,
            categories: filteredData.length,
            yearRange: `${yearRange.start} - ${yearRange.end}`
        };
    };

    if (loading) {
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
              <MapPin size={64} className="mx-auto mb-4 text-gray-300" />
              <p className="text-gray-600 text-lg mb-2">No Data Available</p>
              <p className="text-gray-500 text-sm">Upload CSV files to view analytics for {name}</p>
            </div>
          </div>
        );
    }

    const dominantCategory = getDominantCategory();
    const statsForCards = getFilteredStatsForCards();

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">Origin Analytics</h2>
                    <p className="text-gray-600 text-sm mt-1">
                        {selectedRegions.length > 0 
                            ? `Showing ${selectedRegions.length} selected region(s)`
                            : `Showing all regions`
                        }
                        {` • ${yearRange.start} - ${yearRange.end}`}
                    </p>
                </div>
                <button
                    onClick={() => setShowFilters(!showFilters)}
                    className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium shadow-md"
                >
                    <Filter size={20} />
                    Filters
                    {(selectedRegions.length > 0 || yearRange.start !== availableYears[0] || yearRange.end !== availableYears[availableYears.length - 1]) && (
                        <span className="bg-white text-indigo-600 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">
                            {selectedRegions.length || '•'}
                        </span>
                    )}
                </button>
            </div>

            {showFilters && (
                <div className="bg-white border-2 border-indigo-200 rounded-xl p-6 shadow-lg">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-gray-800">Filter Options</h3>
                        <button onClick={() => setShowFilters(false)} className="text-gray-500 hover:text-gray-700">
                            <X size={24} />
                        </button>
                    </div>

                    <div className="mb-6">
                        <h4 className="font-medium text-gray-700 mb-3">Year Range</h4>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm text-gray-600 mb-1">Start Year</label>
                                <select
                                    value={tempFilters.yearStart}
                                    onChange={(e) => setTempFilters({...tempFilters, yearStart: parseInt(e.target.value)})}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                >
                                    {availableYears.filter(year => year <= tempFilters.yearEnd).map(year => (
                                        <option key={year} value={year}>{year}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm text-gray-600 mb-1">End Year</label>
                                <select
                                    value={tempFilters.yearEnd}
                                    onChange={(e) => setTempFilters({...tempFilters, yearEnd: parseInt(e.target.value)})}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                >
                                    {availableYears.filter(year => year >= tempFilters.yearStart).map(year => (
                                        <option key={year} value={year}>{year}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="mb-6">
                        <h4 className="font-medium text-gray-700 mb-3">Select Regions ({tempFilters.regions.length} selected)</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto p-2 border border-gray-200 rounded-lg">
                            {ALL_REGIONS.map(region => (
                                <label key={region} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={tempFilters.regions.includes(region)}
                                        onChange={() => toggleRegion(region)}
                                        className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                                    />
                                    <span className="text-sm text-gray-700">
                                        {REGION_DISPLAY_NAMES[region] || region}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <button
                            onClick={applyFilters}
                            className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
                        >
                            Apply Filters
                        </button>
                        <button
                            onClick={resetFilters}
                            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                        >
                            Reset All
                        </button>
                    </div>
                </div>
            )}

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl shadow p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-blue-600 text-sm font-medium">Total Emigrants</p>
                            <p className="text-3xl font-bold text-gray-800 mt-2">
                                {statsForCards.totalRecords.toLocaleString()}
                            </p>
                        </div>
                        <Users size={40} className="text-blue-500 opacity-30" />
                    </div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl shadow p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-green-600 text-sm font-medium">Regions Shown</p>
                            <p className="text-3xl font-bold text-gray-800 mt-2">{statsForCards.categories}</p>
                        </div>
                        <Globe size={40} className="text-green-500 opacity-30" />
                    </div>
                </div>

                <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl shadow p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-yellow-600 text-sm font-medium">Time Period</p>
                            <p className="text-xl font-bold text-gray-800 mt-2">{statsForCards.yearRange}</p>
                        </div>
                        <TrendingUp size={40} className="text-yellow-500 opacity-30" />
                    </div>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl shadow p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-purple-600 text-sm font-medium">Dominant Region</p>
                            <p className="text-sm font-bold text-gray-800 mt-2">
                                {dominantCategory?.name?.length > 20 
                                    ? dominantCategory.name.substring(0, 20) + '...' 
                                    : dominantCategory?.name || 'N/A'}
                            </p>
                            <p className="text-xs text-gray-600">
                                {dominantCategory?.percentage}% ({dominantCategory?.count.toLocaleString()})
                            </p>
                        </div>
                        <Award size={40} className="text-purple-500 opacity-30" />
                    </div>
                </div>
            </div>

            {/* Choropleth Map */}
            <div className="bg-white rounded-xl shadow-md p-6">
                <div className="flex items-center gap-3 mb-4">
                    <MapPin size={24} className="text-indigo-600" />
                    <h3 className="text-xl font-semibold text-gray-800">Regional Heat Map</h3>
                </div>
                <ChoroplethMap data={filteredData} />
            </div>

            {/* Bar Chart */}
            <div className="bg-white rounded-xl shadow-md p-6">
                <div className="flex items-center gap-3 mb-4">
                    <TrendingUp size={24} className="text-green-500" />
                    <h3 className="text-xl font-semibold text-gray-800">Top Regions</h3>
                </div>
                {filteredData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={400}>
                        <BarChart data={filteredData.slice(0, 10)} layout="vertical" margin={{ left: 10, right: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis type="number" />
                            <YAxis dataKey="name" type="category" width={100} fontSize={11} />
                            <Tooltip formatter={(value) => value.toLocaleString()} />
                            <Bar dataKey="value" fill="#10B981" name="Emigrants" radius={[0, 8, 8, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                ) : (
                    <p className="text-center text-gray-500 py-8">No data available</p>
                )}
            </div>

            {/* Line Chart - Trend */}
            <div className="bg-white rounded-xl shadow-md p-6">
                <div className="flex items-center gap-3 mb-4">
                    <TrendingUp size={24} className="text-purple-500" />
                    <h3 className="text-xl font-semibold text-gray-800">Emigration Trend Over Time</h3>
                </div>
                {filteredTrendData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={350}>
                        <LineChart data={filteredTrendData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="year" />
                            <YAxis />
                            <Tooltip formatter={(value) => value.toLocaleString()} />
                            <Legend />
                            <Line 
                                type="monotone" 
                                dataKey="value" 
                                stroke="#8B5CF6" 
                                strokeWidth={2}
                                dot={{ fill: '#8B5CF6', r: 4 }}
                                activeDot={{ r: 6 }}
                                name="Total Emigrants"
                            />
                        </LineChart>
                    </ResponsiveContainer>
                ) : (
                    <p className="text-center text-gray-500 py-8">No trend data available</p>
                )}
            </div>

            {/* Summary Table */}
           <div className="bg-white rounded-xl shadow-md p-6">
  <h3 className="text-xl font-semibold text-gray-800 mb-4">Regional Summary Table</h3>
  <div className="overflow-x-auto">
    <table className="w-full">
      <thead className="bg-green-100 border-b-2 border-green-300">
        <tr>
          <th className="px-6 py-3 text-left text-xs font-bold text-green-900 uppercase tracking-wider">Rank</th>
          <th className="px-6 py-3 text-left text-xs font-bold text-green-900 uppercase tracking-wider">Region</th>
          <th className="px-6 py-3 text-right text-xs font-bold text-green-900 uppercase tracking-wider">Emigrants</th>
          <th className="px-6 py-3 text-right text-xs font-bold text-green-900 uppercase tracking-wider">Percentage</th>
        </tr>
      </thead>
      <tbody className="bg-white divide-y divide-gray-200">
        {filteredData
          .sort((a, b) => b.value - a.value)
          .map((item, index) => {
            const total = filteredData.reduce((sum, d) => sum + d.value, 0);
            const percentage = ((item.value / total) * 100).toFixed(2);
            const isTopThree = index < 3;
            
            let medalColor = 'bg-gray-100 text-gray-600';
            if (index === 0) medalColor = 'bg-yellow-400 text-yellow-900';
            else if (index === 1) medalColor = 'bg-gray-300 text-gray-900';
            else if (index === 2) medalColor = 'bg-orange-400 text-orange-900';
            
            return (
              <tr 
                key={item.id} 
                className={`hover:bg-green-50 transition-colors ${
                  isTopThree ? 'bg-green-50 border-l-4 border-green-400' : ''
                }`}
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className={`flex items-center justify-center w-8 h-8 rounded-full ${medalColor} font-bold text-sm`}>
                    {index + 1}
                  </div>
                </td>
                <td className={`px-6 py-4 text-sm ${isTopThree ? 'font-semibold text-gray-900' : 'text-gray-900'}`}>
                  {REGION_DISPLAY_NAMES[item.name] || item.name}
                </td>
                <td className={`px-6 py-4 text-sm text-right ${isTopThree ? 'font-bold text-gray-900' : 'font-semibold text-gray-900'}`}>
                  {item.value.toLocaleString()}
                </td>
                <td className={`px-6 py-4 text-sm text-right ${isTopThree ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>
                  {percentage}%
                </td>
              </tr>
            );
          })}
      </tbody>
      <tfoot className="bg-green-100 font-bold border-t-2 border-green-300">
        <tr>
          <td colSpan="2" className="px-6 py-3 text-sm text-green-900">Total</td>
          <td className="px-6 py-3 text-sm text-green-900 text-right">
            {filteredData.reduce((sum, item) => sum + item.value, 0).toLocaleString()}
          </td>
          <td className="px-6 py-3 text-sm text-green-900 text-right">100.00%</td>
        </tr>
      </tfoot>
    </table>
                </div>
            </div>
        </div>
    );
}

export default OriginAnalytics;