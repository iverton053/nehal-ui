import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Phone,
  Calendar,
  FileText,
  Send,
  Video,
  MessageSquare,
  MessageCircle,
  Clock,
  User,
  X,
  Check,
  Loader2
} from 'lucide-react';
import { crmService } from '../../services/crmService';
import { useCommunicationBridge } from '../../hooks/useCommunicationBridge';
import { useAppStore } from '../../stores';

interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone?: string;
  company?: string;
}

interface ContactQuickActionsProps {
  contact: Contact;
  onEmailSent?: (emailData: any) => void;
  onCallLogged?: (callData: any) => void;
  onMeetingScheduled?: (meetingData: any) => void;
  onDocumentShared?: (documentData: any) => void;
  onMessageSent?: (messageData: any) => void;
}

const ContactQuickActions: React.FC<ContactQuickActionsProps> = ({
  contact,
  onEmailSent,
  onCallLogged,
  onMeetingScheduled,
  onDocumentShared,
  onMessageSent
}) => {
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showCallModal, setShowCallModal] = useState(false);
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [messageContent, setMessageContent] = useState('');

  // Communication bridge for messaging
  const { sendQuickMessage, navigateToConversation, currentUser } = useCommunicationBridge();
  const setActiveSection = useAppStore(state => state.setActiveSection);

  const [emailData, setEmailData] = useState({
    subject: '',
    body: '',
    template: 'none'
  });

  const [callData, setCallData] = useState({
    duration: '',
    outcome: 'connected',
    notes: '',
    followUpDate: ''
  });

  const [meetingData, setMeetingData] = useState({
    title: `Meeting with ${contact.fullName}`,
    date: '',
    time: '',
    duration: '30',
    type: 'video',
    notes: ''
  });

  const [documentData, setDocumentData] = useState({
    documentName: '',
    message: ''
  });

  const emailTemplates = [
    { id: 'none', name: 'Blank Email' },
    { id: 'intro', name: 'Introduction Email' },
    { id: 'followup', name: 'Follow-up Email' },
    { id: 'meeting', name: 'Meeting Request' },
    { id: 'proposal', name: 'Proposal Email' }
  ];

  const handleSendEmail = async () => {
    setLoading(true);
    try {
      const emailPayload = {
        contactId: contact.id,
        to: contact.email,
        subject: emailData.subject,
        body: emailData.body,
        template: emailData.template,
        sentAt: new Date()
      };
      // Actually send the email via Resend
      await crmService.sendContactEmail(contact.id, emailPayload);
      if (onEmailSent) {
        onEmailSent(emailPayload);
      }
      setShowEmailModal(false);
      setEmailData({ subject: '', body: '', template: 'none' });
    } catch (error) {
      console.error('Error sending email:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogCall = async () => {
    setLoading(true);
    try {
      const callPayload = {
        contactId: contact.id,
        ...callData,
        loggedAt: new Date()
      };
      await crmService.logContactCall(contact.id, callPayload);
      if (onCallLogged) {
        onCallLogged(callPayload);
      }
      setShowCallModal(false);
      setCallData({ duration: '', outcome: 'connected', notes: '', followUpDate: '' });
    } catch (error) {
      console.error('Error logging call:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleMeeting = async () => {
    setLoading(true);
    try {
      const meetingPayload = {
        contactId: contact.id,
        ...meetingData,
        participants: [contact.email],
        scheduledAt: new Date()
      };
      await crmService.scheduleContactMeeting(contact.id, meetingPayload);
      if (onMeetingScheduled) {
        onMeetingScheduled(meetingPayload);
      }
      setShowMeetingModal(false);
      setMeetingData({
        title: `Meeting with ${contact.fullName}`,
        date: '',
        time: '',
        duration: '30',
        type: 'video',
        notes: ''
      });
    } catch (error) {
      console.error('Error scheduling meeting:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleShareDocument = async () => {
    setLoading(true);
    try {
      const documentPayload = {
        contactId: contact.id,
        ...documentData,
        sharedAt: new Date()
      };
      await crmService.shareContactDocument(contact.id, documentPayload);
      if (onDocumentShared) {
        onDocumentShared(documentPayload);
      }
      setShowDocumentModal(false);
      setDocumentData({ documentName: '', message: '' });
    } catch (error) {
      console.error('Error sharing document:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!messageContent.trim()) return;

    setLoading(true);
    try {
      await sendQuickMessage({
        recipientId: contact.id,
        recipientName: contact.fullName,
        recipientEmail: contact.email,
        content: messageContent,
        entityRef: {
          type: 'client',
          id: contact.id,
          name: contact.fullName,
        },
      });

      if (onMessageSent) {
        onMessageSent({
          contactId: contact.id,
          content: messageContent,
          sentAt: new Date(),
        });
      }

      setShowMessageModal(false);
      setMessageContent('');

      // Optionally navigate to Communication Hub
      // setActiveSection('communication');
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGoToConversation = () => {
    navigateToConversation(contact.id);
    setActiveSection('communication');
    setShowMessageModal(false);
  };

  return (
    <>
      <div className="flex items-center space-x-2">
        {/* Email Button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowEmailModal(true)}
          className="p-2 bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 rounded-lg border border-blue-500/30 transition-all"
          title="Send Email"
        >
          <Mail className="w-4 h-4" />
        </motion.button>

        {/* Call Button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowCallModal(true)}
          className="p-2 bg-green-600/20 hover:bg-green-600/30 text-green-400 rounded-lg border border-green-500/30 transition-all"
          title="Log Call"
        >
          <Phone className="w-4 h-4" />
        </motion.button>

        {/* Meeting Button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowMeetingModal(true)}
          className="p-2 bg-purple-600/20 hover:bg-purple-600/30 text-purple-400 rounded-lg border border-purple-500/30 transition-all"
          title="Schedule Meeting"
        >
          <Calendar className="w-4 h-4" />
        </motion.button>

        {/* Document Button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowDocumentModal(true)}
          className="p-2 bg-orange-600/20 hover:bg-orange-600/30 text-orange-400 rounded-lg border border-orange-500/30 transition-all"
          title="Share Document"
        >
          <FileText className="w-4 h-4" />
        </motion.button>

        {/* Message Button - Communication Hub Integration */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowMessageModal(true)}
          className="p-2 bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-400 rounded-lg border border-cyan-500/30 transition-all"
          title="Send Message"
        >
          <MessageCircle className="w-4 h-4" />
        </motion.button>
      </div>

      {/* Email Modal */}
      <AnimatePresence>
        {showEmailModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-xl p-6 w-full max-w-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <Mail className="w-6 h-6 text-blue-400" />
                  <h3 className="text-xl font-semibold text-white">Send Email to {contact.fullName}</h3>
                </div>
                <button onClick={() => setShowEmailModal(false)} className="text-gray-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">To</label>
                  <input
                    type="email"
                    value={contact.email}
                    disabled
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-gray-400 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Template</label>
                  <select
                    value={emailData.template}
                    onChange={(e) => setEmailData({ ...emailData, template: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {emailTemplates.map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Subject</label>
                  <input
                    type="text"
                    value={emailData.subject}
                    onChange={(e) => setEmailData({ ...emailData, subject: e.target.value })}
                    placeholder="Email subject"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Message</label>
                  <textarea
                    value={emailData.body}
                    onChange={(e) => setEmailData({ ...emailData, body: e.target.value })}
                    rows={6}
                    placeholder="Email message"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowEmailModal(false)}
                    disabled={loading}
                    className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 text-white rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSendEmail}
                    disabled={loading}
                    className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white rounded-lg transition-colors flex items-center justify-center space-x-2"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    <span>{loading ? 'Sending...' : 'Send Email'}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Call Modal */}
      <AnimatePresence>
        {showCallModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-xl p-6 w-full max-w-lg"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <Phone className="w-6 h-6 text-green-400" />
                  <h3 className="text-xl font-semibold text-white">Log Call with {contact.fullName}</h3>
                </div>
                <button onClick={() => setShowCallModal(false)} className="text-gray-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Contact</label>
                  <div className="flex items-center space-x-2 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2">
                    <User className="w-4 h-4 text-gray-400" />
                    <span className="text-white">{contact.fullName}</span>
                    <span className="text-gray-400">•</span>
                    <span className="text-gray-400">{contact.phone || 'No phone'}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Duration (min)</label>
                    <input
                      type="number"
                      value={callData.duration}
                      onChange={(e) => setCallData({ ...callData, duration: e.target.value })}
                      placeholder="15"
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Outcome</label>
                    <select
                      value={callData.outcome}
                      onChange={(e) => setCallData({ ...callData, outcome: e.target.value })}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-green-500"
                    >
                      <option value="connected">Connected</option>
                      <option value="voicemail">Voicemail</option>
                      <option value="no_answer">No Answer</option>
                      <option value="busy">Busy</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Call Notes</label>
                  <textarea
                    value={callData.notes}
                    onChange={(e) => setCallData({ ...callData, notes: e.target.value })}
                    rows={4}
                    placeholder="What was discussed?"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Follow-up Date (Optional)</label>
                  <input
                    type="date"
                    value={callData.followUpDate}
                    onChange={(e) => setCallData({ ...callData, followUpDate: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowCallModal(false)}
                    disabled={loading}
                    className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 text-white rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleLogCall}
                    disabled={loading}
                    className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-800 text-white rounded-lg transition-colors flex items-center justify-center space-x-2"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    <span>{loading ? 'Logging...' : 'Log Call'}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Meeting Modal */}
      <AnimatePresence>
        {showMeetingModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-xl p-6 w-full max-w-lg"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <Calendar className="w-6 h-6 text-purple-400" />
                  <h3 className="text-xl font-semibold text-white">Schedule Meeting</h3>
                </div>
                <button onClick={() => setShowMeetingModal(false)} className="text-gray-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Meeting Title</label>
                  <input
                    type="text"
                    value={meetingData.title}
                    onChange={(e) => setMeetingData({ ...meetingData, title: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Participant</label>
                  <div className="flex items-center space-x-2 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2">
                    <User className="w-4 h-4 text-gray-400" />
                    <span className="text-white">{contact.fullName}</span>
                    <span className="text-gray-400">•</span>
                    <span className="text-gray-400">{contact.email}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Date</label>
                    <input
                      type="date"
                      value={meetingData.date}
                      onChange={(e) => setMeetingData({ ...meetingData, date: e.target.value })}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Time</label>
                    <input
                      type="time"
                      value={meetingData.time}
                      onChange={(e) => setMeetingData({ ...meetingData, time: e.target.value })}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Duration (min)</label>
                    <select
                      value={meetingData.duration}
                      onChange={(e) => setMeetingData({ ...meetingData, duration: e.target.value })}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="15">15 min</option>
                      <option value="30">30 min</option>
                      <option value="45">45 min</option>
                      <option value="60">1 hour</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Type</label>
                    <select
                      value={meetingData.type}
                      onChange={(e) => setMeetingData({ ...meetingData, type: e.target.value })}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="video">Video Call</option>
                      <option value="phone">Phone Call</option>
                      <option value="in-person">In-Person</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Notes (Optional)</label>
                  <textarea
                    value={meetingData.notes}
                    onChange={(e) => setMeetingData({ ...meetingData, notes: e.target.value })}
                    rows={3}
                    placeholder="Meeting agenda or notes"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                  />
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowMeetingModal(false)}
                    disabled={loading}
                    className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 text-white rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleScheduleMeeting}
                    disabled={loading}
                    className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 text-white rounded-lg transition-colors flex items-center justify-center space-x-2"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calendar className="w-4 h-4" />}
                    <span>{loading ? 'Scheduling...' : 'Schedule'}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Document Modal */}
      <AnimatePresence>
        {showDocumentModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-xl p-6 w-full max-w-lg"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <FileText className="w-6 h-6 text-orange-400" />
                  <h3 className="text-xl font-semibold text-white">Share Document</h3>
                </div>
                <button onClick={() => setShowDocumentModal(false)} className="text-gray-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Share With</label>
                  <div className="flex items-center space-x-2 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2">
                    <User className="w-4 h-4 text-gray-400" />
                    <span className="text-white">{contact.fullName}</span>
                    <span className="text-gray-400">•</span>
                    <span className="text-gray-400">{contact.email}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Document</label>
                  <select
                    value={documentData.documentName}
                    onChange={(e) => setDocumentData({ ...documentData, documentName: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="">Select a document</option>
                    <option value="proposal.pdf">Proposal.pdf</option>
                    <option value="contract.pdf">Contract.pdf</option>
                    <option value="presentation.pptx">Presentation.pptx</option>
                    <option value="brochure.pdf">Brochure.pdf</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Message (Optional)</label>
                  <textarea
                    value={documentData.message}
                    onChange={(e) => setDocumentData({ ...documentData, message: e.target.value })}
                    rows={4}
                    placeholder="Add a message with the document"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                  />
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowDocumentModal(false)}
                    disabled={loading}
                    className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 text-white rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleShareDocument}
                    disabled={loading}
                    className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-800 text-white rounded-lg transition-colors flex items-center justify-center space-x-2"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    <span>{loading ? 'Sharing...' : 'Share'}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Message Modal - Communication Hub Integration */}
      <AnimatePresence>
        {showMessageModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-xl p-6 w-full max-w-lg"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <MessageCircle className="w-6 h-6 text-cyan-400" />
                  <h3 className="text-xl font-semibold text-white">Message {contact.fullName}</h3>
                </div>
                <button onClick={() => setShowMessageModal(false)} className="text-gray-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">To</label>
                  <div className="flex items-center space-x-2 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2">
                    <User className="w-4 h-4 text-gray-400" />
                    <span className="text-white">{contact.fullName}</span>
                    {contact.company && (
                      <>
                        <span className="text-gray-400">•</span>
                        <span className="text-gray-400">{contact.company}</span>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Message</label>
                  <textarea
                    value={messageContent}
                    onChange={(e) => setMessageContent(e.target.value)}
                    rows={5}
                    placeholder="Type your message..."
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none"
                    autoFocus
                  />
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowMessageModal(false)}
                    disabled={loading}
                    className="px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 text-white rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleGoToConversation}
                    className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors flex items-center space-x-2"
                    title="Open full conversation"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Open Chat</span>
                  </button>
                  <button
                    onClick={handleSendMessage}
                    disabled={loading || !messageContent.trim()}
                    className="flex-1 px-4 py-2 bg-cyan-600 hover:bg-cyan-700 disabled:bg-cyan-800 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center justify-center space-x-2"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    <span>{loading ? 'Sending...' : 'Send'}</span>
                  </button>
                </div>

                <p className="text-xs text-gray-500 text-center">
                  Messages are sent via Communication Hub and stored securely
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ContactQuickActions;
