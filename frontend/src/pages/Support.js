// frontend/src/pages/Support.js
import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const Support = () => {
  const [activeTab, setActiveTab] = useState('contact');
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [chatRoomId, setChatRoomId] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [ticketForm, setTicketForm] = useState({
    subject: '',
    description: '',
    category: 'inquiry',
    priority: 'medium'
  });
  const socketRef = useRef(null);
  const chatEndRef = useRef(null);
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (token && activeTab === 'chat') {
      // Initialize socket connection
      socketRef.current = io(API_URL, {
        auth: { token }
      });

      socketRef.current.on('connect', () => {
        setIsConnected(true);
        console.log('Connected to support chat');
      });

      socketRef.current.on('disconnect', () => {
        setIsConnected(false);
      });

      socketRef.current.on('new_message', (message) => {
        setChatMessages(prev => [...prev, message]);
      });

      socketRef.current.on('support_room_created', ({ roomId }) => {
        setChatRoomId(roomId);
        socketRef.current.emit('join_chat', roomId);
      });

      return () => {
        if (socketRef.current) {
          socketRef.current.disconnect();
        }
      };
    }
  }, [token, activeTab]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  useEffect(() => {
    if (token) {
      fetchTickets();
    }
  }, [token]);

  const fetchTickets = async () => {
    try {
      const response = await fetch(`${API_URL}/api/support/tickets`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setTickets(data.data);
      }
    } catch (error) {
      console.error('Error fetching tickets:', error);
    }
  };

  const startChat = () => {
    if (!socketRef.current) return;
    socketRef.current.emit('request_support', {
      message: 'User requesting support assistance'
    });
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !chatRoomId) return;

    socketRef.current.emit('chat_message', {
      roomId: chatRoomId,
      message: newMessage.trim()
    });

    setNewMessage('');
  };

  const submitTicket = async (e) => {
    e.preventDefault();
    if (!token) {
      toast.error('Please login to submit a ticket');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/support/tickets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(ticketForm)
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Support ticket submitted successfully!');
        setTicketForm({
          subject: '',
          description: '',
          category: 'inquiry',
          priority: 'medium'
        });
        fetchTickets();
        setActiveTab('tickets');
      } else {
        toast.error(data.message || 'Failed to submit ticket');
      }
    } catch (error) {
      toast.error('Error submitting ticket');
    }
  };

  const faqItems = [
    {
      question: 'How do I book a tour in Lalibela?',
      answer: 'Browse our destinations, select your preferred tour or activity, choose your dates, and complete the booking process. You can pay using Telebirr, CBE Birr, or card.'
    },
    {
      question: 'What payment methods are accepted?',
      answer: 'We accept Telebirr, CBE Birr, and international credit/debit cards (Visa, Mastercard) for your convenience.'
    },
    {
      question: 'Can I cancel my booking?',
      answer: 'Yes, bookings can be cancelled up to 24 hours before the scheduled date. Refunds are processed within 5-7 business days.'
    },
    {
      question: 'Are guides available for the rock-hewn churches?',
      answer: 'Yes, licensed guides are available for all major sites. You can book a guided tour through our platform.'
    },
    {
      question: 'What is the best time to visit Lalibela?',
      answer: 'The best time is from October to March when the weather is dry and pleasant. Timkat (Ethiopian Epiphany) in January is particularly special.'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-4">
            Customer Support
          </h1>
          <p className="text-xl text-gray-300">
            We're here to help you with your Lalibela tourism experience
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap justify-center gap-4 mb-8">
          {['contact', 'chat', 'tickets', 'faq'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-3 rounded-full font-medium transition-all ${activeTab === tab
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-lg'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Contact Info Tab */}
        {activeTab === 'contact' && (
          <div className="grid md:grid-cols-3 gap-6 mb-12">
            <div className="bg-gray-800/50 backdrop-blur rounded-2xl p-6 text-center border border-gray-700">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Phone Support</h3>
              <p className="text-gray-400 mb-4">Available 24/7</p>
              <a href="tel:+251911234567" className="text-amber-400 font-medium hover:text-amber-300">
                +251 911 234 567
              </a>
            </div>

            <div className="bg-gray-800/50 backdrop-blur rounded-2xl p-6 text-center border border-gray-700">
              <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Email Support</h3>
              <p className="text-gray-400 mb-4">Response within 24 hours</p>
              <a href="mailto:support@lalibelatourism.com" className="text-amber-400 font-medium hover:text-amber-300">
                support@lalibelatourism.com
              </a>
            </div>

            <div className="bg-gray-800/50 backdrop-blur rounded-2xl p-6 text-center border border-gray-700">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Visit Us</h3>
              <p className="text-gray-400 mb-4">Our local office</p>
              <p className="text-amber-400 font-medium">
                Lalibela Town Center, Ethiopia
              </p>
            </div>
          </div>
        )}

        {/* Live Chat Tab */}
        {activeTab === 'chat' && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-gray-800/50 backdrop-blur rounded-2xl border border-gray-700 overflow-hidden">
              <div className="bg-gradient-to-r from-amber-500 to-orange-600 p-4 flex items-center justify-between">
                <h3 className="text-white font-semibold">Live Chat Support</h3>
                <div className={`flex items-center ${isConnected ? 'text-green-200' : 'text-red-200'}`}>
                  <div className={`w-2 h-2 rounded-full mr-2 ${isConnected ? 'bg-green-400' : 'bg-red-400'}`}></div>
                  {isConnected ? 'Connected' : 'Disconnected'}
                </div>
              </div>

              {!token ? (
                <div className="p-8 text-center">
                  <p className="text-gray-300 mb-4">Please login to use live chat</p>
                  <Link to="/login" className="bg-amber-500 text-white px-6 py-2 rounded-full hover:bg-amber-600">
                    Login
                  </Link>
                </div>
              ) : !chatRoomId ? (
                <div className="p-8 text-center">
                  <p className="text-gray-300 mb-4">Click below to start a chat with our support team</p>
                  <button
                    onClick={startChat}
                    className="bg-gradient-to-r from-amber-500 to-orange-600 text-white px-8 py-3 rounded-full font-medium hover:shadow-lg transition-all"
                  >
                    Start Chat
                  </button>
                </div>
              ) : (
                <>
                  <div className="h-96 overflow-y-auto p-4 space-y-4">
                    {chatMessages.map((msg, index) => (
                      <div
                        key={index}
                        className={`flex ${msg.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${msg.sender_id === user?.id
                            ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white'
                            : 'bg-gray-700 text-gray-200'
                          }`}>
                          <p className="text-sm font-medium mb-1">{msg.sender_name}</p>
                          <p>{msg.message}</p>
                        </div>
                      </div>
                    ))}
                    <div ref={chatEndRef} />
                  </div>

                  <form onSubmit={sendMessage} className="p-4 border-t border-gray-700">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Type your message..."
                        className="flex-1 bg-gray-700 border border-gray-600 rounded-full px-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="submit"
                        className="bg-gradient-to-r from-amber-500 to-orange-600 text-white px-6 py-2 rounded-full hover:shadow-lg"
                      >
                        Send
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        )}

        {/* Tickets Tab */}
        {activeTab === 'tickets' && (
          <div className="max-w-4xl mx-auto">
            {!token ? (
              <div className="bg-gray-800/50 backdrop-blur rounded-2xl p-8 text-center border border-gray-700">
                <p className="text-gray-300 mb-4">Please login to submit or view tickets</p>
                <Link to="/login" className="bg-amber-500 text-white px-6 py-2 rounded-full hover:bg-amber-600">
                  Login
                </Link>
              </div>
            ) : (
              <div className="grid lg:grid-cols-2 gap-8">
                {/* Submit Ticket Form */}
                <div className="bg-gray-800/50 backdrop-blur rounded-2xl p-6 border border-gray-700">
                  <h3 className="text-xl font-semibold text-white mb-6">Submit a Ticket</h3>
                  <form onSubmit={submitTicket} className="space-y-4">
                    <div>
                      <label className="block text-gray-300 mb-2">Subject</label>
                      <input
                        type="text"
                        value={ticketForm.subject}
                        onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                        required
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-300 mb-2">Category</label>
                      <select
                        value={ticketForm.category}
                        onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                      >
                        <option value="inquiry">General Inquiry</option>
                        <option value="booking">Booking Issue</option>
                        <option value="payment">Payment Issue</option>
                        <option value="technical">Technical Problem</option>
                        <option value="complaint">Complaint</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-gray-300 mb-2">Priority</label>
                      <select
                        value={ticketForm.priority}
                        onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value })}
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-gray-300 mb-2">Description</label>
                      <textarea
                        value={ticketForm.description}
                        onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
                        required
                        rows={4}
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-gradient-to-r from-amber-500 to-orange-600 text-white py-3 rounded-lg font-medium hover:shadow-lg transition-all"
                    >
                      Submit Ticket
                    </button>
                  </form>
                </div>

                {/* Existing Tickets */}
                <div className="bg-gray-800/50 backdrop-blur rounded-2xl p-6 border border-gray-700">
                  <h3 className="text-xl font-semibold text-white mb-6">Your Tickets</h3>
                  {tickets.length === 0 ? (
                    <p className="text-gray-400 text-center py-8">No tickets yet</p>
                  ) : (
                    <div className="space-y-4 max-h-96 overflow-y-auto">
                      {tickets.map((ticket) => (
                        <div key={ticket.id} className="bg-gray-700/50 rounded-lg p-4">
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="text-white font-medium">{ticket.subject}</h4>
                            <span className={`px-2 py-1 rounded text-xs ${ticket.status === 'open' ? 'bg-green-500/20 text-green-400' :
                                ticket.status === 'in_progress' ? 'bg-blue-500/20 text-blue-400' :
                                  ticket.status === 'resolved' ? 'bg-gray-500/20 text-gray-400' :
                                    'bg-amber-500/20 text-amber-400'
                              }`}>
                              {ticket.status.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-gray-400 text-sm truncate">{ticket.description}</p>
                          <p className="text-gray-500 text-xs mt-2">
                            {new Date(ticket.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* FAQ Tab */}
        {activeTab === 'faq' && (
          <div className="max-w-3xl mx-auto space-y-4">
            {faqItems.map((item, index) => (
              <details key={index} className="bg-gray-800/50 backdrop-blur rounded-2xl border border-gray-700 overflow-hidden group">
                <summary className="p-6 cursor-pointer flex justify-between items-center text-white font-medium hover:bg-gray-700/30 transition-colors">
                  {item.question}
                  <svg className="w-5 h-5 text-amber-400 transform group-open:rotate-180 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </summary>
                <div className="px-6 pb-6 text-gray-300">
                  {item.answer}
                </div>
              </details>
            ))}
          </div>
        )}

        {/* Back to Home */}
        <div className="text-center mt-12">
          <Link to="/" className="text-amber-400 hover:text-amber-300 font-medium">
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Support;