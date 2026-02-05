import { motion } from 'framer-motion';
import { ArrowLeft, Cookie } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Cookie Policy Page
 */
const CookiePolicy = () => {
  const lastUpdated = 'December 25, 2025';

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900">
      {/* Header */}
      <div className="bg-gray-900/80 backdrop-blur-lg border-b border-purple-500/20">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <Link
            to="/"
            className="inline-flex items-center space-x-2 text-purple-400 hover:text-purple-300 transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <div className="flex items-center space-x-3">
            <Cookie className="w-8 h-8 text-purple-400" />
            <h1 className="text-3xl font-bold text-white">Cookie Policy</h1>
          </div>
          <p className="text-gray-400 mt-2">Last updated: {lastUpdated}</p>
        </div>
      </div>

      {/* Content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-4xl mx-auto px-4 py-12"
      >
        <div className="prose prose-invert prose-purple max-w-none">
          <div className="space-y-8 text-gray-300">
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">1. What Are Cookies?</h2>
              <p>
                Cookies are small text files that are placed on your computer or mobile device when
                you visit a website. They are widely used to make websites work more efficiently and
                to provide information to the website owners.
              </p>
              <p className="mt-4">
                Cookies help us understand how you use our Services, remember your preferences, and
                improve your overall experience.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">2. Types of Cookies We Use</h2>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">2.1 Essential Cookies</h3>
              <p>
                These cookies are necessary for the website to function properly. They enable core
                functionality such as security, network management, and account access. You cannot
                opt out of these cookies.
              </p>
              <div className="mt-4 p-4 bg-gray-800/50 rounded-lg border border-purple-500/20">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="text-left py-2 text-white">Cookie</th>
                      <th className="text-left py-2 text-white">Purpose</th>
                      <th className="text-left py-2 text-white">Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-gray-800">
                      <td className="py-2">session_id</td>
                      <td className="py-2">User authentication</td>
                      <td className="py-2">Session</td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-2">csrf_token</td>
                      <td className="py-2">Security protection</td>
                      <td className="py-2">Session</td>
                    </tr>
                    <tr>
                      <td className="py-2">cookie_consent</td>
                      <td className="py-2">Remember consent choice</td>
                      <td className="py-2">1 year</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">2.2 Performance Cookies</h3>
              <p>
                These cookies help us understand how visitors interact with our website by collecting
                and reporting information anonymously. They help us improve our Services.
              </p>
              <div className="mt-4 p-4 bg-gray-800/50 rounded-lg border border-purple-500/20">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="text-left py-2 text-white">Cookie</th>
                      <th className="text-left py-2 text-white">Purpose</th>
                      <th className="text-left py-2 text-white">Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-gray-800">
                      <td className="py-2">_ga</td>
                      <td className="py-2">Google Analytics</td>
                      <td className="py-2">2 years</td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-2">_gid</td>
                      <td className="py-2">Google Analytics</td>
                      <td className="py-2">24 hours</td>
                    </tr>
                    <tr>
                      <td className="py-2">_gat</td>
                      <td className="py-2">Google Analytics throttle</td>
                      <td className="py-2">1 minute</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">2.3 Functional Cookies</h3>
              <p>
                These cookies enable enhanced functionality and personalization, such as remembering
                your preferences and settings.
              </p>
              <div className="mt-4 p-4 bg-gray-800/50 rounded-lg border border-purple-500/20">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="text-left py-2 text-white">Cookie</th>
                      <th className="text-left py-2 text-white">Purpose</th>
                      <th className="text-left py-2 text-white">Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-gray-800">
                      <td className="py-2">theme</td>
                      <td className="py-2">Remember theme preference</td>
                      <td className="py-2">1 year</td>
                    </tr>
                    <tr className="border-b border-gray-800">
                      <td className="py-2">language</td>
                      <td className="py-2">Remember language setting</td>
                      <td className="py-2">1 year</td>
                    </tr>
                    <tr>
                      <td className="py-2">sidebar_state</td>
                      <td className="py-2">Remember sidebar preference</td>
                      <td className="py-2">30 days</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">2.4 Marketing Cookies</h3>
              <p>
                These cookies are used to track visitors across websites to display relevant
                advertisements. They are placed by third-party advertising networks with our permission.
              </p>
              <div className="mt-4 p-4 bg-gray-800/50 rounded-lg border border-purple-500/20">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="text-left py-2 text-white">Cookie</th>
                      <th className="text-left py-2 text-white">Purpose</th>
                      <th className="text-left py-2 text-white">Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-gray-800">
                      <td className="py-2">_fbp</td>
                      <td className="py-2">Facebook Pixel</td>
                      <td className="py-2">3 months</td>
                    </tr>
                    <tr>
                      <td className="py-2">_gcl_au</td>
                      <td className="py-2">Google Ads conversion</td>
                      <td className="py-2">3 months</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">3. Third-Party Cookies</h2>
              <p>
                Some cookies are placed by third-party services that appear on our pages. We do not
                control these cookies. Third parties that may set cookies include:
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-2">
                <li><strong>Google Analytics:</strong> Website analytics</li>
                <li><strong>Facebook:</strong> Social media features and advertising</li>
                <li><strong>Stripe:</strong> Payment processing</li>
                <li><strong>Intercom:</strong> Customer support chat</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">4. Managing Cookies</h2>
              <p>
                You can control and manage cookies in various ways. Please note that removing or
                blocking cookies may impact your user experience and some functionality may no
                longer be available.
              </p>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">4.1 Browser Settings</h3>
              <p>
                Most browsers allow you to manage cookie settings. You can set your browser to:
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-2">
                <li>Block all cookies</li>
                <li>Accept only first-party cookies</li>
                <li>Delete cookies when you close the browser</li>
                <li>Browse in private/incognito mode</li>
              </ul>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">4.2 Browser-Specific Instructions</h3>
              <ul className="list-disc pl-6 mt-2 space-y-2">
                <li><a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300">Google Chrome</a></li>
                <li><a href="https://support.mozilla.org/en-US/kb/cookies-information-websites-store-on-your-computer" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300">Mozilla Firefox</a></li>
                <li><a href="https://support.apple.com/guide/safari/manage-cookies-sfri11471/mac" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300">Safari</a></li>
                <li><a href="https://support.microsoft.com/en-us/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300">Microsoft Edge</a></li>
              </ul>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">4.3 Opt-Out Tools</h3>
              <ul className="list-disc pl-6 mt-2 space-y-2">
                <li><a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300">Google Analytics Opt-out</a></li>
                <li><a href="https://www.facebook.com/help/568137493302217" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300">Facebook Ad Preferences</a></li>
                <li><a href="https://optout.networkadvertising.org/" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:text-purple-300">Network Advertising Initiative Opt-out</a></li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">5. Local Storage and Similar Technologies</h2>
              <p>
                In addition to cookies, we may use other similar technologies such as:
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-2">
                <li><strong>Local Storage:</strong> Data stored in your browser that persists after closing</li>
                <li><strong>Session Storage:</strong> Data stored temporarily during your browsing session</li>
                <li><strong>Web Beacons:</strong> Small graphics used to track user behavior</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">6. Updates to This Policy</h2>
              <p>
                We may update this Cookie Policy from time to time to reflect changes in our practices
                or for operational, legal, or regulatory reasons. We encourage you to review this page
                periodically for the latest information.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">7. Contact Us</h2>
              <p>
                If you have any questions about our use of cookies, please contact us:
              </p>
              <div className="mt-4 p-4 bg-gray-800/50 rounded-lg border border-purple-500/20">
                <p><strong>Iverton AI</strong></p>
                <p>Email: <a href="mailto:privacy@ivertonai.com" className="text-purple-400 hover:text-purple-300">privacy@ivertonai.com</a></p>
                <p>Support: <a href="mailto:support@ivertonai.com" className="text-purple-400 hover:text-purple-300">support@ivertonai.com</a></p>
                <p>Phone: +91 90575 43220</p>
              </div>
            </section>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default CookiePolicy;
