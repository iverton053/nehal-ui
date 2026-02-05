import React from 'react';
import { motion } from 'framer-motion';
import {
  Globe, Users, DollarSign, Calendar, Target, MapPin, Smartphone, Monitor
} from 'lucide-react';

interface CampaignPreviewProps {
  campaignData: {
    name?: string;
    platform?: string | string[];
    objective?: string;
    budget?: number;
    budgetType?: 'daily' | 'lifetime';
    startDate?: string;
    endDate?: string;
    locations?: string[];
    ageRange?: { min: number; max: number };
    gender?: string;
    interests?: string[];
    devices?: string[];
    headlines?: string[];
    descriptions?: string[];
    callToAction?: string;
    images?: string[];
  };
}

const CampaignPreview: React.FC<CampaignPreviewProps> = ({ campaignData }) => {
  const platforms = Array.isArray(campaignData.platform)
    ? campaignData.platform
    : [campaignData.platform];

  const getPlatformPreview = (platform: string) => {
    const normalizedPlatform = platform?.toLowerCase();
    switch (normalizedPlatform) {
      case 'facebook':
      case 'facebook_ads':
        return <FacebookPreview data={campaignData} />;
      case 'instagram':
      case 'instagram_ads':
        return <InstagramPreview data={campaignData} />;
      case 'google':
      case 'google_ads':
        return <GooglePreview data={campaignData} />;
      case 'linkedin':
      case 'linkedin_ads':
        return <LinkedInPreview data={campaignData} />;
      case 'youtube':
        return <GooglePreview data={campaignData} />; // YouTube uses Google Ads format
      default:
        return <GenericPreview data={campaignData} platform={platform} />;
    }
  };

  return (
    <div className="space-y-8">
      {/* Campaign Summary */}
      <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
          <Target className="w-5 h-5 mr-2 text-purple-400" />
          Campaign Summary
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gray-900/50 rounded-lg p-4">
            <p className="text-gray-400 text-sm">Campaign Name</p>
            <p className="text-white font-medium truncate">{campaignData.name || 'Untitled Campaign'}</p>
          </div>

          <div className="bg-gray-900/50 rounded-lg p-4">
            <p className="text-gray-400 text-sm">Objective</p>
            <p className="text-white font-medium capitalize">{campaignData.objective || 'Not set'}</p>
          </div>

          <div className="bg-gray-900/50 rounded-lg p-4">
            <p className="text-gray-400 text-sm flex items-center">
              <DollarSign className="w-4 h-4 mr-1" />
              Budget
            </p>
            <p className="text-white font-medium">
              ₹{campaignData.budget?.toLocaleString('en-IN') || '0'}
              <span className="text-gray-400 text-sm ml-1">
                /{campaignData.budgetType === 'lifetime' ? 'total' : 'day'}
              </span>
            </p>
          </div>

          <div className="bg-gray-900/50 rounded-lg p-4">
            <p className="text-gray-400 text-sm flex items-center">
              <Calendar className="w-4 h-4 mr-1" />
              Schedule
            </p>
            <p className="text-white font-medium text-sm">
              {campaignData.startDate
                ? new Date(campaignData.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
                : 'Start now'}
              {campaignData.endDate && (
                <> - {new Date(campaignData.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Targeting Summary */}
      <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
          <Users className="w-5 h-5 mr-2 text-blue-400" />
          Audience Targeting
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div>
            <p className="text-gray-400 text-sm flex items-center mb-2">
              <MapPin className="w-4 h-4 mr-1" />
              Locations
            </p>
            <div className="flex flex-wrap gap-1">
              {(campaignData.locations || ['India']).map((loc, i) => (
                <span key={i} className="px-2 py-1 bg-gray-700/50 text-gray-300 text-sm rounded">
                  {loc}
                </span>
              ))}
            </div>
          </div>

          <div>
            <p className="text-gray-400 text-sm mb-2">Age Range</p>
            <p className="text-white">
              {campaignData.ageRange?.min || 18} - {campaignData.ageRange?.max || 65} years
            </p>
          </div>

          <div>
            <p className="text-gray-400 text-sm mb-2">Gender</p>
            <p className="text-white capitalize">{campaignData.gender || 'All'}</p>
          </div>

          {campaignData.interests && campaignData.interests.length > 0 && (
            <div className="col-span-2 md:col-span-3">
              <p className="text-gray-400 text-sm mb-2">Interests</p>
              <div className="flex flex-wrap gap-1">
                {campaignData.interests.slice(0, 5).map((interest, i) => (
                  <span key={i} className="px-2 py-1 bg-blue-600/20 text-blue-300 text-sm rounded-full">
                    {interest}
                  </span>
                ))}
                {campaignData.interests.length > 5 && (
                  <span className="px-2 py-1 text-gray-500 text-sm">
                    +{campaignData.interests.length - 5} more
                  </span>
                )}
              </div>
            </div>
          )}

          {campaignData.devices && campaignData.devices.length > 0 && (
            <div>
              <p className="text-gray-400 text-sm flex items-center mb-2">
                <Smartphone className="w-4 h-4 mr-1" />
                Devices
              </p>
              <div className="flex gap-2">
                {campaignData.devices.includes('mobile') && <Smartphone className="w-5 h-5 text-green-400" />}
                {campaignData.devices.includes('desktop') && <Monitor className="w-5 h-5 text-green-400" />}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Platform Previews */}
      <div className="space-y-6">
        <h3 className="text-lg font-semibold text-white flex items-center">
          <Globe className="w-5 h-5 mr-2 text-green-400" />
          Ad Previews
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {platforms.filter(Boolean).map((platform, index) => (
            <motion.div
              key={platform}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              {getPlatformPreview(platform)}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Facebook Ad Preview
const FacebookPreview: React.FC<{ data: any }> = ({ data }) => (
  <div className="bg-white rounded-xl overflow-hidden shadow-lg">
    <div className="p-4 border-b border-gray-200">
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold">
          📘
        </div>
        <div>
          <p className="font-semibold text-gray-900">Your Business</p>
          <p className="text-xs text-gray-500">Sponsored · 🌐</p>
        </div>
      </div>
    </div>

    <div className="p-4">
      <p className="text-gray-900 mb-3">
        {data.descriptions?.[0] || 'Your ad description will appear here. Make it compelling!'}
      </p>
    </div>

    {data.images?.[0] ? (
      <img src={data.images[0]} alt="Ad" className="w-full aspect-video object-cover" />
    ) : (
      <div className="w-full aspect-video bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
        <p className="text-white font-medium">Your Image Here</p>
      </div>
    )}

    <div className="p-4 bg-gray-50">
      <p className="text-xs text-gray-500 uppercase">yourwebsite.com</p>
      <p className="font-semibold text-gray-900">{data.headlines?.[0] || 'Your Headline Here'}</p>
      <p className="text-sm text-gray-600">{data.descriptions?.[1] || 'Secondary description'}</p>
    </div>

    <div className="p-4 border-t border-gray-200">
      <button className="w-full py-2 bg-blue-600 text-white font-medium rounded-lg">
        {data.callToAction || 'Learn More'}
      </button>
    </div>
  </div>
);

// Instagram Ad Preview
const InstagramPreview: React.FC<{ data: any }> = ({ data }) => (
  <div className="bg-white rounded-xl overflow-hidden shadow-lg max-w-sm mx-auto">
    <div className="p-3 flex items-center justify-between border-b border-gray-100">
      <div className="flex items-center space-x-3">
        <div className="w-8 h-8 bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 rounded-full p-0.5">
          <div className="w-full h-full bg-white rounded-full flex items-center justify-center text-sm">
            📷
          </div>
        </div>
        <div>
          <p className="font-semibold text-gray-900 text-sm">yourbrand</p>
          <p className="text-xs text-gray-500">Sponsored</p>
        </div>
      </div>
    </div>

    {data.images?.[0] ? (
      <img src={data.images[0]} alt="Ad" className="w-full aspect-square object-cover" />
    ) : (
      <div className="w-full aspect-square bg-gradient-to-br from-pink-500 via-purple-500 to-blue-500 flex items-center justify-center">
        <p className="text-white font-medium">Your Image</p>
      </div>
    )}

    <div className="p-4">
      <button className="w-full py-2 bg-blue-500 text-white font-medium rounded-lg text-sm mb-3">
        {data.callToAction || 'Learn More'}
      </button>
      <p className="text-sm">
        <span className="font-semibold text-gray-900">yourbrand</span>{' '}
        <span className="text-gray-800">{data.descriptions?.[0] || 'Your caption here...'}</span>
      </p>
    </div>
  </div>
);

// Google Search Ad Preview
const GooglePreview: React.FC<{ data: any }> = ({ data }) => (
  <div className="bg-white rounded-xl overflow-hidden shadow-lg p-4">
    <div className="mb-2">
      <span className="text-xs font-medium text-gray-700 bg-gray-100 px-2 py-0.5 rounded">Ad</span>
    </div>

    <div className="space-y-1">
      <p className="text-blue-800 text-lg font-medium hover:underline cursor-pointer">
        {data.headlines?.[0] || 'Your Headline Here'} | {data.headlines?.[1] || 'Second Headline'}
      </p>
      <p className="text-green-700 text-sm">www.yourwebsite.com</p>
      <p className="text-gray-600 text-sm">
        {data.descriptions?.[0] || 'Your ad description will appear here. Make it compelling and include a call to action.'}
      </p>
    </div>

    {/* Sitelinks */}
    <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-gray-100">
      <p className="text-blue-800 text-sm hover:underline cursor-pointer">Learn More</p>
      <p className="text-blue-800 text-sm hover:underline cursor-pointer">Contact Us</p>
      <p className="text-blue-800 text-sm hover:underline cursor-pointer">Pricing</p>
      <p className="text-blue-800 text-sm hover:underline cursor-pointer">Get Started</p>
    </div>
  </div>
);

// LinkedIn Ad Preview
const LinkedInPreview: React.FC<{ data: any }> = ({ data }) => (
  <div className="bg-white rounded-xl overflow-hidden shadow-lg">
    <div className="p-4 flex items-center space-x-3 border-b border-gray-200">
      <div className="w-12 h-12 bg-blue-700 rounded flex items-center justify-center text-white font-bold">
        💼
      </div>
      <div>
        <p className="font-semibold text-gray-900">Your Company</p>
        <p className="text-xs text-gray-500">Promoted</p>
      </div>
    </div>

    <div className="p-4">
      <p className="text-gray-900 mb-3">
        {data.descriptions?.[0] || 'Your professional ad copy goes here. Target B2B audiences effectively.'}
      </p>
    </div>

    {data.images?.[0] ? (
      <img src={data.images[0]} alt="Ad" className="w-full aspect-video object-cover" />
    ) : (
      <div className="w-full aspect-video bg-gradient-to-br from-blue-700 to-blue-900 flex items-center justify-center">
        <p className="text-white font-medium">Your Professional Image</p>
      </div>
    )}

    <div className="p-4 bg-gray-50">
      <p className="font-semibold text-gray-900">{data.headlines?.[0] || 'Professional Headline'}</p>
      <p className="text-sm text-gray-600">yourcompany.com</p>
    </div>

    <div className="p-4 border-t border-gray-200">
      <button className="px-6 py-2 bg-blue-600 text-white font-medium rounded-full">
        {data.callToAction || 'Learn More'}
      </button>
    </div>
  </div>
);

// Generic Preview
const GenericPreview: React.FC<{ data: any; platform: string }> = ({ data, platform }) => (
  <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden p-6">
    <div className="text-center">
      <p className="text-gray-400 mb-2">Preview for</p>
      <p className="text-xl font-semibold text-white capitalize">{platform?.replace('_', ' ')}</p>
    </div>

    <div className="mt-6 space-y-4">
      <div>
        <p className="text-gray-400 text-sm">Headline</p>
        <p className="text-white font-medium">{data.headlines?.[0] || 'Your headline'}</p>
      </div>
      <div>
        <p className="text-gray-400 text-sm">Description</p>
        <p className="text-gray-300">{data.descriptions?.[0] || 'Your description'}</p>
      </div>
      <div>
        <p className="text-gray-400 text-sm">CTA</p>
        <span className="px-4 py-2 bg-purple-600 text-white rounded-lg inline-block">
          {data.callToAction || 'Learn More'}
        </span>
      </div>
    </div>
  </div>
);

export default CampaignPreview;
