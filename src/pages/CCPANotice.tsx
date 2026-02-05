import { useState } from 'react';
import { Shield, ChevronLeft, CheckCircle, AlertCircle, Mail, Phone, MapPin } from 'lucide-react';
import { COMPANY_CONFIG } from '../config/api';

export default function CCPANotice() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDoNotSell = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/compliance/do-not-sell', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      if (response.ok) {
        setSubmitted(true);
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to submit request');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900">
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="mb-8">
          <a
            href="/"
            className="inline-flex items-center text-purple-400 hover:text-purple-300 mb-6"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Home
          </a>
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-purple-500/20 rounded-xl">
              <Shield className="w-8 h-8 text-purple-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">California Privacy Notice</h1>
              <p className="text-gray-400">CCPA Consumer Rights</p>
            </div>
          </div>
          <p className="text-gray-400">Last updated: {new Date().toLocaleDateString()}</p>
        </div>

        {/* Content */}
        <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 space-y-8">
          {/* Introduction */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Your California Privacy Rights</h2>
            <p className="text-gray-300 leading-relaxed">
              This California Privacy Notice supplements the information contained in our Privacy Policy
              and applies solely to California residents. This notice is provided pursuant to the
              California Consumer Privacy Act of 2018 ("CCPA") as amended by the California Privacy
              Rights Act ("CPRA").
            </p>
          </section>

          {/* Categories of Personal Information */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Categories of Personal Information We Collect</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-700">
                    <th className="text-left py-3 px-4 text-gray-400 font-medium">Category</th>
                    <th className="text-left py-3 px-4 text-gray-400 font-medium">Examples</th>
                    <th className="text-left py-3 px-4 text-gray-400 font-medium">Collected</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300">
                  <tr className="border-b border-gray-700/50">
                    <td className="py-3 px-4 font-medium">Identifiers</td>
                    <td className="py-3 px-4">Name, email, account name, IP address</td>
                    <td className="py-3 px-4 text-green-400">Yes</td>
                  </tr>
                  <tr className="border-b border-gray-700/50">
                    <td className="py-3 px-4 font-medium">Commercial Information</td>
                    <td className="py-3 px-4">Purchase history, subscription details</td>
                    <td className="py-3 px-4 text-green-400">Yes</td>
                  </tr>
                  <tr className="border-b border-gray-700/50">
                    <td className="py-3 px-4 font-medium">Internet Activity</td>
                    <td className="py-3 px-4">Browsing history, interactions with our service</td>
                    <td className="py-3 px-4 text-green-400">Yes</td>
                  </tr>
                  <tr className="border-b border-gray-700/50">
                    <td className="py-3 px-4 font-medium">Geolocation Data</td>
                    <td className="py-3 px-4">Approximate location based on IP</td>
                    <td className="py-3 px-4 text-green-400">Yes</td>
                  </tr>
                  <tr className="border-b border-gray-700/50">
                    <td className="py-3 px-4 font-medium">Professional Information</td>
                    <td className="py-3 px-4">Job title, company name</td>
                    <td className="py-3 px-4 text-green-400">Yes</td>
                  </tr>
                  <tr className="border-b border-gray-700/50">
                    <td className="py-3 px-4 font-medium">Inferences</td>
                    <td className="py-3 px-4">Preferences, characteristics, behavior</td>
                    <td className="py-3 px-4 text-green-400">Yes</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium">Sensitive Personal Information</td>
                    <td className="py-3 px-4">Account login credentials</td>
                    <td className="py-3 px-4 text-green-400">Yes</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Your Rights */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Your Rights Under CCPA/CPRA</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-700/30 rounded-lg">
                <h3 className="font-medium text-white mb-2">Right to Know</h3>
                <p className="text-gray-400 text-sm">
                  Request disclosure of personal information we collect, use, and share about you.
                </p>
              </div>
              <div className="p-4 bg-gray-700/30 rounded-lg">
                <h3 className="font-medium text-white mb-2">Right to Delete</h3>
                <p className="text-gray-400 text-sm">
                  Request deletion of personal information we have collected from you.
                </p>
              </div>
              <div className="p-4 bg-gray-700/30 rounded-lg">
                <h3 className="font-medium text-white mb-2">Right to Correct</h3>
                <p className="text-gray-400 text-sm">
                  Request correction of inaccurate personal information we maintain about you.
                </p>
              </div>
              <div className="p-4 bg-gray-700/30 rounded-lg">
                <h3 className="font-medium text-white mb-2">Right to Opt-Out</h3>
                <p className="text-gray-400 text-sm">
                  Opt-out of the sale or sharing of your personal information.
                </p>
              </div>
              <div className="p-4 bg-gray-700/30 rounded-lg">
                <h3 className="font-medium text-white mb-2">Right to Limit Use</h3>
                <p className="text-gray-400 text-sm">
                  Limit the use and disclosure of sensitive personal information.
                </p>
              </div>
              <div className="p-4 bg-gray-700/30 rounded-lg">
                <h3 className="font-medium text-white mb-2">Right to Non-Discrimination</h3>
                <p className="text-gray-400 text-sm">
                  Not receive discriminatory treatment for exercising your privacy rights.
                </p>
              </div>
            </div>
          </section>

          {/* Do Not Sell Form */}
          <section className="border-t border-gray-700 pt-8">
            <h2 className="text-xl font-semibold text-white mb-4">
              Do Not Sell or Share My Personal Information
            </h2>
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-6">
              {submitted ? (
                <div className="flex items-center gap-3 text-green-400">
                  <CheckCircle className="w-6 h-6" />
                  <div>
                    <p className="font-medium">Request Submitted Successfully</p>
                    <p className="text-sm text-gray-400">
                      We will process your request within 15 business days.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleDoNotSell} className="space-y-4">
                  <p className="text-gray-300 text-sm">
                    To opt-out of the sale or sharing of your personal information, please enter
                    your email address below. We will update your preferences within 15 business days.
                  </p>
                  {error && (
                    <div className="flex items-center gap-2 text-red-400 text-sm">
                      <AlertCircle className="w-4 h-4" />
                      {error}
                    </div>
                  )}
                  <div className="flex gap-3">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      required
                      className="flex-1 px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
                    >
                      {loading ? 'Submitting...' : 'Submit Request'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </section>

          {/* How to Exercise Your Rights */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">How to Exercise Your Rights</h2>
            <p className="text-gray-300 mb-4">
              You may exercise your rights by contacting us through any of the following methods:
            </p>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="flex items-start gap-3 p-4 bg-gray-700/30 rounded-lg">
                <Mail className="w-5 h-5 text-purple-400 mt-0.5" />
                <div>
                  <p className="font-medium text-white">Email</p>
                  <a href={`mailto:${COMPANY_CONFIG.emails.privacy}`} className="text-purple-400 hover:underline text-sm">
                    {COMPANY_CONFIG.emails.privacy}
                  </a>
                </div>
              </div>
              {COMPANY_CONFIG.phone && (
              <div className="flex items-start gap-3 p-4 bg-gray-700/30 rounded-lg">
                <Phone className="w-5 h-5 text-purple-400 mt-0.5" />
                <div>
                  <p className="font-medium text-white">Phone</p>
                  <p className="text-gray-400 text-sm">{COMPANY_CONFIG.phone}</p>
                </div>
              </div>
              )}
              {COMPANY_CONFIG.address && (
              <div className="flex items-start gap-3 p-4 bg-gray-700/30 rounded-lg">
                <MapPin className="w-5 h-5 text-purple-400 mt-0.5" />
                <div>
                  <p className="font-medium text-white">Mail</p>
                  <p className="text-gray-400 text-sm">{COMPANY_CONFIG.address}</p>
                </div>
              </div>
              )}
            </div>
          </section>

          {/* Response Timeframe */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Response Timeframe</h2>
            <p className="text-gray-300">
              We will respond to your request within 45 days. If we need more time, we will notify
              you of the reason and extension period in writing. If you have an account with us,
              we will deliver our written response to that account. If you do not have an account,
              we will deliver our response by mail or electronically, at your option.
            </p>
          </section>

          {/* Verification */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Verification Process</h2>
            <p className="text-gray-300">
              When you submit a request, we will verify your identity by matching information you
              provide with information we have on file. Depending on the type of request and the
              sensitivity of the information involved, we may require additional verification methods.
            </p>
          </section>

          {/* Authorized Agents */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Authorized Agents</h2>
            <p className="text-gray-300">
              You may designate an authorized agent to make a request on your behalf. To do so,
              you must provide the authorized agent with written permission and verify your identity
              directly with us, or the agent must provide proof of power of attorney.
            </p>
          </section>

          {/* Financial Incentives */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Financial Incentives</h2>
            <p className="text-gray-300">
              We do not offer financial incentives that are discriminatory for consumers who exercise
              their privacy rights.
            </p>
          </section>

          {/* Contact Information */}
          <section className="border-t border-gray-700 pt-8">
            <h2 className="text-xl font-semibold text-white mb-4">Contact Us</h2>
            <p className="text-gray-300">
              If you have any questions about this California Privacy Notice or our privacy practices,
              please contact us at:
            </p>
            <div className="mt-4 p-4 bg-gray-700/30 rounded-lg">
              <p className="text-white font-medium">{COMPANY_CONFIG.name}</p>
              <p className="text-gray-400">Privacy Team</p>
              {COMPANY_CONFIG.address && <p className="text-gray-400">{COMPANY_CONFIG.address}</p>}
              <p className="text-purple-400">{COMPANY_CONFIG.emails.privacy}</p>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-gray-500 text-sm">
          <p>&copy; {new Date().getFullYear()} IvertonAI. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}
