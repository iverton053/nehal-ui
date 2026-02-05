import { useState } from 'react';
import { Shield, ChevronLeft, CheckCircle, AlertCircle, Mail, Phone, MapPin, Download, Trash2, Edit, Eye, Ban } from 'lucide-react';
import { COMPANY_CONFIG } from '../config/api';

export default function GDPRCompliance() {
  const [email, setEmail] = useState('');
  const [requestType, setRequestType] = useState<'access' | 'rectification' | 'erasure' | 'portability' | 'restriction' | 'objection'>('access');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/compliance/gdpr-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, requestType }),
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

  const rightsList = [
    {
      id: 'access',
      title: 'Right of Access',
      icon: Eye,
      description: 'You have the right to obtain confirmation as to whether your personal data is being processed and access to that data.',
    },
    {
      id: 'rectification',
      title: 'Right to Rectification',
      icon: Edit,
      description: 'You have the right to have inaccurate personal data corrected and incomplete data completed.',
    },
    {
      id: 'erasure',
      title: 'Right to Erasure',
      icon: Trash2,
      description: 'Also known as the "right to be forgotten", you can request deletion of your personal data in certain circumstances.',
    },
    {
      id: 'portability',
      title: 'Right to Data Portability',
      icon: Download,
      description: 'You have the right to receive your personal data in a structured, commonly used, machine-readable format.',
    },
    {
      id: 'restriction',
      title: 'Right to Restriction',
      icon: Ban,
      description: 'You can request that we restrict the processing of your personal data in certain circumstances.',
    },
    {
      id: 'objection',
      title: 'Right to Object',
      icon: Shield,
      description: 'You have the right to object to processing of your personal data for direct marketing or based on legitimate interests.',
    },
  ];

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
              <h1 className="text-3xl font-bold text-white">GDPR Compliance</h1>
              <p className="text-gray-400">Your Rights Under the General Data Protection Regulation</p>
            </div>
          </div>
          <p className="text-gray-400">Last updated: {new Date().toLocaleDateString()}</p>
        </div>

        {/* Content */}
        <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-8 space-y-8">
          {/* Introduction */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">About GDPR</h2>
            <p className="text-gray-300 leading-relaxed">
              The General Data Protection Regulation (GDPR) is a comprehensive data protection law that applies
              to organizations processing personal data of individuals in the European Union (EU) and European
              Economic Area (EEA). At IvertonAI, we are committed to protecting your privacy and ensuring
              compliance with GDPR requirements.
            </p>
          </section>

          {/* Legal Basis for Processing */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Legal Basis for Processing</h2>
            <p className="text-gray-300 mb-4">
              We process your personal data based on the following legal grounds:
            </p>
            <div className="space-y-3">
              <div className="p-4 bg-gray-700/30 rounded-lg">
                <h3 className="font-medium text-white mb-1">Contractual Necessity</h3>
                <p className="text-gray-400 text-sm">
                  Processing necessary to provide our services as per your subscription agreement.
                </p>
              </div>
              <div className="p-4 bg-gray-700/30 rounded-lg">
                <h3 className="font-medium text-white mb-1">Consent</h3>
                <p className="text-gray-400 text-sm">
                  For marketing communications, analytics, and non-essential cookies where you have given explicit consent.
                </p>
              </div>
              <div className="p-4 bg-gray-700/30 rounded-lg">
                <h3 className="font-medium text-white mb-1">Legitimate Interests</h3>
                <p className="text-gray-400 text-sm">
                  For fraud prevention, security, and improving our services where this does not override your rights.
                </p>
              </div>
              <div className="p-4 bg-gray-700/30 rounded-lg">
                <h3 className="font-medium text-white mb-1">Legal Obligations</h3>
                <p className="text-gray-400 text-sm">
                  When we are required to process data to comply with applicable laws and regulations.
                </p>
              </div>
            </div>
          </section>

          {/* Your Rights */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Your Rights Under GDPR</h2>
            <p className="text-gray-300 mb-4">
              As a data subject, you have the following rights regarding your personal data:
            </p>
            <div className="grid md:grid-cols-2 gap-4">
              {rightsList.map((right) => {
                const IconComponent = right.icon;
                return (
                  <div key={right.id} className="p-4 bg-gray-700/30 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <IconComponent className="w-5 h-5 text-purple-400" />
                      <h3 className="font-medium text-white">{right.title}</h3>
                    </div>
                    <p className="text-gray-400 text-sm">{right.description}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Data We Collect */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Categories of Personal Data</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-700">
                    <th className="text-left py-3 px-4 text-gray-400 font-medium">Category</th>
                    <th className="text-left py-3 px-4 text-gray-400 font-medium">Examples</th>
                    <th className="text-left py-3 px-4 text-gray-400 font-medium">Retention</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300">
                  <tr className="border-b border-gray-700/50">
                    <td className="py-3 px-4 font-medium">Identity Data</td>
                    <td className="py-3 px-4">Name, username, job title</td>
                    <td className="py-3 px-4">Duration of account + 30 days</td>
                  </tr>
                  <tr className="border-b border-gray-700/50">
                    <td className="py-3 px-4 font-medium">Contact Data</td>
                    <td className="py-3 px-4">Email address, phone number</td>
                    <td className="py-3 px-4">Duration of account + 30 days</td>
                  </tr>
                  <tr className="border-b border-gray-700/50">
                    <td className="py-3 px-4 font-medium">Technical Data</td>
                    <td className="py-3 px-4">IP address, browser type, device info</td>
                    <td className="py-3 px-4">90 days</td>
                  </tr>
                  <tr className="border-b border-gray-700/50">
                    <td className="py-3 px-4 font-medium">Usage Data</td>
                    <td className="py-3 px-4">How you use our services</td>
                    <td className="py-3 px-4">12 months</td>
                  </tr>
                  <tr className="border-b border-gray-700/50">
                    <td className="py-3 px-4 font-medium">Marketing Data</td>
                    <td className="py-3 px-4">Preferences, communication history</td>
                    <td className="py-3 px-4">Until consent withdrawn</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium">Financial Data</td>
                    <td className="py-3 px-4">Payment details, billing address</td>
                    <td className="py-3 px-4">7 years (legal requirement)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* International Transfers */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">International Data Transfers</h2>
            <p className="text-gray-300">
              When we transfer your personal data outside the EEA, we ensure appropriate safeguards are in place:
            </p>
            <ul className="mt-4 space-y-2 text-gray-300">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Standard Contractual Clauses (SCCs) approved by the European Commission</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Transfers to countries with adequacy decisions</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Binding Corporate Rules where applicable</span>
              </li>
            </ul>
          </section>

          {/* Submit Request Form */}
          <section className="border-t border-gray-700 pt-8">
            <h2 className="text-xl font-semibold text-white mb-4">
              Submit a GDPR Request
            </h2>
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-6">
              {submitted ? (
                <div className="flex items-center gap-3 text-green-400">
                  <CheckCircle className="w-6 h-6" />
                  <div>
                    <p className="font-medium">Request Submitted Successfully</p>
                    <p className="text-sm text-gray-400">
                      We will respond to your request within 30 days as required by GDPR.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitRequest} className="space-y-4">
                  <p className="text-gray-300 text-sm">
                    Select the type of request you would like to make and enter your email address.
                    We will verify your identity before processing your request.
                  </p>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Request Type
                    </label>
                    <select
                      value={requestType}
                      onChange={(e) => setRequestType(e.target.value as any)}
                      className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="access">Access My Data</option>
                      <option value="rectification">Correct My Data</option>
                      <option value="erasure">Delete My Data</option>
                      <option value="portability">Export My Data</option>
                      <option value="restriction">Restrict Processing</option>
                      <option value="objection">Object to Processing</option>
                    </select>
                  </div>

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

          {/* Data Protection Officer */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Data Protection Officer</h2>
            <p className="text-gray-300 mb-4">
              We have appointed a Data Protection Officer (DPO) who is responsible for overseeing
              questions in relation to this notice. You can contact our DPO at:
            </p>
            <div className="p-4 bg-gray-700/30 rounded-lg">
              <p className="text-white font-medium">Data Protection Officer</p>
              <p className="text-purple-400">{COMPANY_CONFIG.emails.dpo}</p>
            </div>
          </section>

          {/* Supervisory Authority */}
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">Right to Lodge a Complaint</h2>
            <p className="text-gray-300">
              If you believe that we have not complied with your data protection rights, you have
              the right to lodge a complaint with a supervisory authority. You can do this in the
              EU member state where you live, work, or where the alleged infringement took place.
            </p>
          </section>

          {/* Contact Information */}
          <section className="border-t border-gray-700 pt-8">
            <h2 className="text-xl font-semibold text-white mb-4">Contact Us</h2>
            <p className="text-gray-300 mb-4">
              For any questions about this GDPR notice or our data protection practices:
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
              <div className="flex items-start gap-3 p-4 bg-gray-700/30 rounded-lg">
                <MapPin className="w-5 h-5 text-purple-400 mt-0.5" />
                <div>
                  <p className="font-medium text-white">Address</p>
                  <p className="text-gray-400 text-sm">
                    123 Business Ave<br />
                    Suite 100
                  </p>
                </div>
              </div>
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
