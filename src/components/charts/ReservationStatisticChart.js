import React, { useState, useEffect } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { MdWarning } from 'react-icons/md';
import http from '../../api/http';

// "ven. 25" on the axis, "vendredi 25 déc." in the tooltip
const dayLabels = (date, fallback) => {
  const day = date ? new Date(`${date}T00:00:00`) : null;
  if (!day || Number.isNaN(day.getTime())) return { label: fallback, fullDate: fallback };
  return {
    label: day.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }),
    fullDate: day.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' })
  };
};

const formatAverage = (total, days) =>
  (days > 0 ? total / days : 0).toLocaleString('fr-FR', { maximumFractionDigits: 1 });

const ReservationStatisticChart = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch weekly reservation data
  useEffect(() => {
    const fetchWeeklyData = async () => {
      try {
        setError(null);
        const response = await http.get('/api/admin/dashboard/weekly-stats');
        
        // Validate response data
        if (Array.isArray(response.data) && response.data.length > 0) {
          // Validate each item has required fields
          const validData = response.data.filter(item => 
            item.week && 
            typeof item.checkIn === 'number' && 
            typeof item.checkOut === 'number'
          );
          
          if (validData.length === 0) {
            throw new Error('Données invalides reçues du serveur');
          }
          // Oldest day first, today last
          setData(validData
            .map((item) => ({ ...item, ...dayLabels(item.date, item.week) }))
            .sort((a, b) => String(a.date).localeCompare(String(b.date))));
        } else {
          throw new Error('Aucune donnée disponible');
        }
      } catch (error) {
        console.error('Error fetching weekly stats:', error);
        setError('Impossible de charger les statistiques. Veuillez réessayer.');
        // Keep default data if API fails
      } finally {
        setLoading(false);
      }
    };

    fetchWeeklyData();
    // Refresh every 5 minutes
    const interval = setInterval(fetchWeeklyData, 300000);
    return () => clearInterval(interval);
  }, []);
  // Calculate metrics with safe handling
  const totalCheckIns = data.reduce((sum, item) => sum + (item.checkIn || 0), 0);
  const totalCheckOuts = data.reduce((sum, item) => sum + (item.checkOut || 0), 0);
  const avgCheckIns = data.length > 0 ? totalCheckIns / data.length : 0;
  const peakDay = data.reduce((max, item) => (item.checkIn > (max?.checkIn || 0) ? item : max), null);
  
  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      // Get full date from payload
      const fullDate = payload[0].payload.fullDate || label;
      
      return (
        <div className="custom-tooltip-pro">
          <div className="tooltip-header">{fullDate}</div>
          <div className="tooltip-content">
            <div className="tooltip-item">
              <span className="tooltip-dot" style={{ backgroundColor: '#6366F1' }}></span>
              <span className="tooltip-label">Arrivées :</span>
              <span className="tooltip-value">{payload[0].value}</span>
            </div>
            <div className="tooltip-item">
              <span className="tooltip-dot" style={{ backgroundColor: '#14B8A6' }}></span>
              <span className="tooltip-label">Départs :</span>
              <span className="tooltip-value">{payload[1].value}</span>
            </div>
            <div className="tooltip-total">
              Total : {payload[0].value + payload[1].value} mouvements
            </div>
          </div>
        </div>
      );
    }
    return null;
  };
  
  // Loading state
  if (loading) {
    return (
      <div className="chart-container pro-chart">
        <div className="chart-loading" style={{ 
          display: 'flex', 
          flexDirection: 'column',
          alignItems: 'center', 
          justifyContent: 'center', 
          minHeight: '400px',
          gap: '16px'
        }}>
          <div className="spinner" style={{
            width: '40px',
            height: '40px',
            border: '4px solid #e5e7eb',
            borderTopColor: '#6366f1',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }}></div>
          <p style={{ color: '#6b7280', fontSize: '14px' }}>Chargement des statistiques...</p>
        </div>
      </div>
    );
  }
  
  // Error state
  if (error) {
    return (
      <div className="chart-container pro-chart">
        <div className="chart-error" style={{ 
          display: 'flex', 
          flexDirection: 'column',
          alignItems: 'center', 
          justifyContent: 'center', 
          minHeight: '400px',
          gap: '16px',
          padding: '20px'
        }}>
          <MdWarning size={48} style={{ color: '#f59e0b' }} />
          <p style={{ color: '#6b7280', fontSize: '14px', textAlign: 'center' }}>{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            style={{
              padding: '8px 16px',
              background: '#6366f1',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 600
            }}
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="chart-container pro-chart">
      <div className="chart-header-pro">
        <div className="chart-title-section">
          <h2 className="chart-title-pro">Arrivées et Départs</h2>
          <p className="chart-subtitle-pro">Les 7 derniers jours, aujourd'hui compris</p>
        </div>
        <div className="chart-metrics-badges">
          {peakDay && (
            <div className="peak-badge">
              <span className="peak-label">Pic :</span>
              <span className="peak-value">{peakDay.label}</span>
            </div>
          )}
        </div>
      </div>
      
      <ResponsiveContainer width="100%" height={320}>
        <AreaChart
          data={data}
          margin={{
            top: 10,
            right: 10,
            left: -20,
            bottom: 0,
          }}
        >
          <defs>
            {/* Enhanced gradients with multiple stops */}
            <linearGradient id="colorCheckInPro" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366F1" stopOpacity={0.4}/>
              <stop offset="50%" stopColor="#8B5CF6" stopOpacity={0.2}/>
              <stop offset="100%" stopColor="#A78BFA" stopOpacity={0.05}/>
            </linearGradient>
            <linearGradient id="colorCheckOutPro" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#14B8A6" stopOpacity={0.3}/>
              <stop offset="50%" stopColor="#10B981" stopOpacity={0.15}/>
              <stop offset="100%" stopColor="#34D399" stopOpacity={0.05}/>
            </linearGradient>
            {/* Glow effect filters */}
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>
          
          <CartesianGrid 
            strokeDasharray="3 3" 
            vertical={false} 
            stroke="#E5E7EB" 
            opacity={0.5}
          />
          
          <XAxis 
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#6B7280', fontSize: 13, fontWeight: 500 }}
            dy={10}
          />
          
          <YAxis 
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#6B7280', fontSize: 12 }}
            domain={[0, 'auto']}
            allowDecimals={false}
            allowDataOverflow={false}
          />
          
          {/* Average reference line */}
          <ReferenceLine 
            y={avgCheckIns} 
            stroke="#9CA3AF" 
            strokeDasharray="5 5" 
            strokeWidth={1}
          />
          
          <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#E5E7EB', strokeWidth: 2 }} />
          
          <Area 
            type="monotone" 
            dataKey="checkIn" 
            stroke="#6366F1" 
            strokeWidth={3}
            fill="url(#colorCheckInPro)" 
            activeDot={{ 
              r: 8, 
              fill: "#6366F1", 
              stroke: "#fff", 
              strokeWidth: 3,
              filter: "url(#glow)"
            }}
            dot={{ 
              r: 4, 
              fill: "#6366F1", 
              stroke: "#fff", 
              strokeWidth: 2 
            }}
            animationDuration={1200}
            animationEasing="ease-in-out"
          />
          
          <Area 
            type="monotone" 
            dataKey="checkOut" 
            stroke="#14B8A6" 
            strokeWidth={3}
            fill="url(#colorCheckOutPro)" 
            activeDot={{ 
              r: 8, 
              fill: "#14B8A6", 
              stroke: "#fff", 
              strokeWidth: 3,
              filter: "url(#glow)"
            }}
            dot={{ 
              r: 4, 
              fill: "#14B8A6", 
              stroke: "#fff", 
              strokeWidth: 2 
            }}
            animationDuration={1200}
            animationEasing="ease-in-out"
          />
        </AreaChart>
      </ResponsiveContainer>
      
      <div className="chart-stats-pro">
        <div className="stat-card-pro check-in-card">
          <div className="stat-icon-pro">
            <div className="icon-circle" style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}>
              <span>↓</span>
            </div>
          </div>
          <div className="stat-content-pro">
            <div className="stat-label-pro">Arrivées</div>
            <div className="stat-value-pro">{totalCheckIns}</div>
            <div className="stat-meta-pro" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span className="stat-avg">Moy : {formatAverage(totalCheckIns, data.length)}/jour</span>
            </div>
          </div>
        </div>
        
        <div className="stat-divider-pro"></div>
        
        <div className="stat-card-pro check-out-card">
          <div className="stat-icon-pro">
            <div className="icon-circle" style={{ background: 'linear-gradient(135deg, #14B8A6 0%, #10B981 100%)' }}>
              <span>↑</span>
            </div>
          </div>
          <div className="stat-content-pro">
            <div className="stat-label-pro">Départs</div>
            <div className="stat-value-pro">{totalCheckOuts}</div>
            <div className="stat-meta-pro" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span className="stat-avg">Moy : {formatAverage(totalCheckOuts, data.length)}/jour</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReservationStatisticChart;
