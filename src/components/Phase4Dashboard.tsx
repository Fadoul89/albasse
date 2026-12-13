import React, { useState } from 'react';
import { TrendingUp, Users, ShoppingCart, Eye, MessageSquare, Target } from 'lucide-react';

export default function Phase4Dashboard() {
  const [activeTrack, setActiveTrack] = useState('overview');

  const metrics = {
    overview: [
      { label: 'Organic Traffic', value: 'TBD', target: '+100%', icon: Eye },
      { label: 'Conversions', value: '0', target: '50+', icon: ShoppingCart },
      { label: 'Email Subscribers', value: '0', target: '500+', icon: Users },
      { label: 'Paid Clicks', value: '0', target: '500', icon: TrendingUp },
    ],
    trackA: [
      { label: 'Cart Abandonment Rate', value: 'TBD', target: '-30%' },
      { label: 'Checkout Completion', value: 'TBD', target: '+25%' },
      { label: 'Product Page CTR', value: 'TBD', target: '+25%' },
      { label: 'Average Order Value', value: 'TBD', target: '+15%' },
    ],
    trackB: [
      { label: 'Meta Pixel Impressions', value: '0', target: '500K' },
      { label: 'Google Ads Clicks', value: '0', target: '100' },
      { label: 'Email Open Rate', value: 'TBD', target: '25%' },
      { label: 'Social Followers', value: '0', target: '2K' },
    ],
    trackC: [
      { label: 'Blog Traffic', value: '0', target: '2K' },
      { label: 'Backlinks', value: '0', target: '20+' },
      { label: 'Keyword Rankings', value: '0', target: '10 top 3' },
      { label: 'Local SEO Position', value: 'TBD', target: '#1-3' },
    ],
    trackD: [
      { label: 'Site Uptime', value: '99.9%', target: '99.9%' },
      { label: 'Core Web Vitals', value: 'TBD', target: 'Green' },
      { label: 'Error Rate', value: '<1%', target: '<1%' },
      { label: 'Response Time', value: 'TBD', target: '<2s' },
    ],
  };

  const tracks = [
    { id: 'overview', label: '📊 Vue d\'ensemble', color: 'bg-blue-500' },
    { id: 'trackA', label: '💰 Track A: Conversions', color: 'bg-green-500' },
    { id: 'trackB', label: '🎯 Track B: Campaigns', color: 'bg-purple-500' },
    { id: 'trackC', label: '🔍 Track C: SEO', color: 'bg-orange-500' },
    { id: 'trackD', label: '🛠️ Track D: Maintenance', color: 'bg-gray-500' },
  ];

  const currentMetrics = metrics[activeTrack as keyof typeof metrics];

  return (
    <div className="bg-gray-900 text-white min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Phase 4: Growth Plan</h1>
          <p className="text-gray-400">Real-time monitoring dashboard</p>
        </div>

        {/* Track Selector */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          {tracks.map((track) => (
            <button
              key={track.id}
              onClick={() => setActiveTrack(track.id)}
              className={`p-4 rounded-lg font-semibold transition-all ${
                activeTrack === track.id
                  ? `${track.color} text-white shadow-lg`
                  : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
              }`}
            >
              {track.label}
            </button>
          ))}
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {currentMetrics.map((metric, idx) => (
            <div
              key={idx}
              className="bg-gray-800 p-6 rounded-lg border border-gray-700 hover:border-gray-600 transition"
            >
              <p className="text-gray-400 text-sm mb-2">{metric.label}</p>
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-3xl font-bold text-white">{metric.value}</p>
                  <p className="text-xs text-green-400 mt-1">Target: {metric.target}</p>
                </div>
                <TrendingUp className="w-8 h-8 text-green-500 opacity-50" />
              </div>
            </div>
          ))}
        </div>

        {/* Action Items */}
        <div className="mt-12 bg-gray-800 p-8 rounded-lg border border-gray-700">
          <h2 className="text-2xl font-bold mb-6">📋 Daily Checklist</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold text-green-400 mb-3">✅ Track A: Conversions</h3>
              <ul className="space-y-2 text-sm text-gray-300">
                <li>□ Trust badges deployed</li>
                <li>□ Checkout form optimized</li>
                <li>□ Product page reviews live</li>
                <li>□ Payment options tested</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-purple-400 mb-3">🎯 Track B: Campaigns</h3>
              <ul className="space-y-2 text-sm text-gray-300">
                <li>□ Meta audiences created</li>
                <li>□ Google Ads campaigns live</li>
                <li>□ Email sequences sent</li>
                <li>□ Social content posted</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-orange-400 mb-3">🔍 Track C: SEO</h3>
              <ul className="space-y-2 text-sm text-gray-300">
                <li>□ Blog articles published</li>
                <li>□ Internal links added</li>
                <li>□ Backlink outreach done</li>
                <li>□ Local SEO optimized</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-gray-400 mb-3">🛠️ Track D: Maintenance</h3>
              <ul className="space-y-2 text-sm text-gray-300">
                <li>□ Site uptime verified</li>
                <li>□ Core Web Vitals checked</li>
                <li>□ Error logs reviewed</li>
                <li>□ Performance optimized</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Phase 4 Timeline */}
        <div className="mt-12 bg-gray-800 p-8 rounded-lg border border-gray-700">
          <h2 className="text-2xl font-bold mb-6">📅 Phase 4 Timeline (30 Days)</h2>
          <div className="space-y-4">
            <div className="flex items-center space-x-4">
              <div className="bg-green-500 text-white rounded-full w-10 h-10 flex items-center justify-center font-bold">1</div>
              <div>
                <p className="font-semibold">Week 1: Foundation</p>
                <p className="text-sm text-gray-400">Trust badges, Meta audiences, Blog outline, Monitoring setup</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="bg-green-500 text-white rounded-full w-10 h-10 flex items-center justify-center font-bold">2</div>
              <div>
                <p className="font-semibold">Week 2: Campaigns Launch</p>
                <p className="text-sm text-gray-400">Meta Pixel live, Google Ads active, Email sequences, Blog articles 1-2</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="bg-yellow-500 text-white rounded-full w-10 h-10 flex items-center justify-center font-bold">3</div>
              <div>
                <p className="font-semibold">Week 3: Optimization</p>
                <p className="text-sm text-gray-400">A/B testing, Conversion tracking, Blog articles 3-7, Backlink outreach</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="bg-blue-500 text-white rounded-full w-10 h-10 flex items-center justify-center font-bold">4</div>
              <div>
                <p className="font-semibold">Week 4: Analysis & Scale</p>
                <p className="text-sm text-gray-400">ROAS analysis, Scale winning ads, Blog articles 8-10, Full audit</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
