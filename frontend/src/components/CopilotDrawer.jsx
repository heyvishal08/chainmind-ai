import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Send,
  X,
  Sparkles,
  ArrowRight,
  ExternalLink,
  Cpu,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  RefreshCw
} from 'lucide-react';
import { sendCopilotChat } from '../services/api';
import Markdown from './Markdown';

export default function CopilotDrawer({ isOpen, onClose, onInspectEvidence, onNavigateToActionCenter }) {
  const [messages, setMessages] = useState([
    {
      id: 'msg-init',
      sender: 'agent',
      thought_process: null,
      tool_called: 'welcome',
      response_markdown:
        `Ask me about stock levels, delayed shipments, supplier performance or contract terms.`,
      citations: [],
      evidence: null,
      action_proposal: null
    }
  ]);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const presetQueries = [
    "Which products are likely to stock out in Delhi next week?",
    "What does our contract with Apex say about late penalties?",
    "Zenith Battery has a 5-day delay. What is our best resolution?",
    "Compare carrier performance and active transit delays."
  ];

  const handleSend = async (queryText) => {
    const textToSend = queryText || prompt;
    if (!textToSend.trim() || loading) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: textToSend
    };

    setMessages((prev) => [...prev, userMsg]);
    setPrompt('');
    setLoading(true);

    try {
      const data = await sendCopilotChat(textToSend);
      const agentMsg = {
        id: `agent-${Date.now()}`,
        sender: 'agent',
        thought_process: data.thought_process,
        tool_called: data.tool_called,
        response_markdown: data.response_markdown,
        citations: data.citations || [],
        action_proposal: data.action_proposal,
        evidence: data.evidence
      };
      setMessages((prev) => [...prev, agentMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'agent',
          response_markdown: `**Error:** Failed to connect to copilot reasoning engine (${err.message}).`,
          citations: []
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="copilot-drawer-backdrop" onClick={onClose}>
      <aside className="copilot-drawer glass-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div className="drawer-title-group">
            <div className="bot-avatar">
              <Bot size={18} color="#1D4ED8" />
            </div>
            <div>
              <h3>Copilot</h3>
              <p className="drawer-subtitle">Answers from your live supply chain data</p>
            </div>
          </div>
          <button className="btn-close" onClick={onClose} id="close-copilot-drawer-btn">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-messages-area" ref={scrollRef}>
          {messages.map((m) => {
            if (m.sender === 'user') {
              return (
                <div key={m.id} className="chat-bubble user-bubble">
                  <p>{m.text}</p>
                </div>
              );
            }

            return (
              <div key={m.id} className="chat-bubble agent-bubble">
                {m.thought_process && m.tool_called && m.tool_called !== 'welcome' && (
                  <details className="agent-trace">
                    <summary>
                      <span>How I got this</span>
                      <code className="md-code">{m.tool_called}</code>
                    </summary>
                    <p>{m.thought_process}</p>
                  </details>
                )}

                <Markdown source={m.response_markdown} />

                {m.action_proposal && (
                  <div className="action-proposal-card">
                    <div className="proposal-header">
                      <CheckCircle2 size={16} color="#10B981" />
                      <span className="proposal-title">Suggested action</span>
                    </div>
                    <p className="proposal-desc">{m.action_proposal.title}</p>
                    <div className="proposal-metrics">
                      <div>
                        <span className="metric-label">Cost</span>
                        <span className="metric-val">₹{m.action_proposal.cost?.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                      </div>
                      <div>
                        <span className="metric-label">Revenue protected</span>
                        <span className="metric-val text-emerald">₹{m.action_proposal.expected_savings?.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                      </div>
                    </div>
                    <button
                      className="btn btn-success btn-sm mt-2"
                      onClick={() => {
                        onClose();
                        onNavigateToActionCenter();
                      }}
                    >
                      <span>Review in Action Center</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                )}

                {m.citations && m.citations.length > 0 && (
                  <div className="citation-container">
                    <span className="citation-header"><BookOpen size={13} /> Sources</span>
                    <div className="citation-tags">
                      {m.citations.map((c, idx) => (
                        <span key={idx} className="badge badge-info">{c}</span>
                      ))}
                    </div>
                  </div>
                )}

                {m.evidence && (
                  <div className="agent-footer-actions">
                    <button
                      className="btn-inspect-evidence"
                      onClick={() => onInspectEvidence(m.evidence, m.thought_process, m.tool_called)}
                    >
                      <Cpu size={13} />
                      <span>Show data used</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="agent-loading-indicator">
              <RefreshCw size={16} className="spin" color="#1D4ED8" />
              <span>Checking inventory, shipments and policies…</span>
            </div>
          )}
        </div>

        {messages.length === 1 && (
        <div className="drawer-presets">
          <span className="preset-label">Try asking</span>
          <div className="preset-chips">
            {presetQueries.map((q, idx) => (
              <button
                key={idx}
                className="chip-btn"
                onClick={() => handleSend(q)}
                disabled={loading}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
        )}

        <div className="drawer-input-container">
          <input
            id="copilot-input-field"
            type="text"
            className="copilot-input"
            placeholder="Ask a question…"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            disabled={loading}
          />
          <button
            id="send-copilot-msg-btn"
            className="btn btn-primary btn-send"
            onClick={() => handleSend()}
            disabled={loading || !prompt.trim()}
          >
            <Send size={16} />
          </button>
        </div>
      </aside>
    </div>
  );
}
