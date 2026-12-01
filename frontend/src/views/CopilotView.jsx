import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  Cpu,
  BookOpen,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Database,
  Terminal,
  Zap
} from 'lucide-react';
import { sendCopilotChat } from '../services/api';
import Markdown from '../components/Markdown';

export default function CopilotView({ onNavigateTab, onInspectEvidence }) {
  const [messages, setMessages] = useState([
    {
      id: 'msg-init',
      sender: 'agent',
      thought_process: null,
      tool_called: 'welcome',
      response_markdown:
        `I can answer questions about stock levels, shipments, suppliers and contracts across the Mumbai, Delhi NCR, Bengaluru and Chennai hubs. ` +
        `Every answer shows the data it was built from.`,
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
  const [activeEvidence, setActiveEvidence] = useState(null);

  const presetQueries = [
    "Which products are likely to stock out in Delhi next week, and what should we do?",
    "What does our contract with Apex Microtronics say about late penalties?",
    "Zenith Battery has a 5-day delay on GaN chargers. What is our best resolution?",
    "Compare carrier performance and active transit delays.",
    "Propose an inter-warehouse stock transfer from Mumbai to Delhi."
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
      if (data.evidence) {
        setActiveEvidence({
          evidence: data.evidence,
          thought: data.thought_process,
          tool: data.tool_called
        });
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'agent',
          response_markdown: `**Error:** Couldn't get an answer (${err.message}). Try again in a moment..`,
          citations: []
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="view-page" id="copilot-studio-view">
      <div className="view-header">
        <div>
          <h1 className="view-title">Copilot</h1>
          <p className="view-description">
            Ask questions in plain language. Answers are built from live inventory, shipment and contract data.
          </p>
        </div>
      </div>

      <div className="copilot-studio-grid">
        {/* Left Column: Full Chat Experience */}
        <div className="glass-panel copilot-chat-window">
          <div className="chat-messages-container" ref={scrollRef}>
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
                          <span className="metric-val mono text-rose">₹{m.action_proposal.cost?.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                        </div>
                        <div>
                          <span className="metric-label">Revenue protected</span>
                          <span className="metric-val mono text-emerald font-bold">₹{m.action_proposal.expected_savings?.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                        </div>
                      </div>
                      <button
                        className="btn btn-success btn-sm mt-2"
                        onClick={() => onNavigateTab('actions')}
                      >
                        <span>Review &amp; approve</span>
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
                        onClick={() => {
                          setActiveEvidence({
                            evidence: m.evidence,
                            thought: m.thought_process,
                            tool: m.tool_called
                          });
                        }}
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

          {/* Preset Prompts */}
          {messages.length === 1 && (
          <div className="studio-preset-bar">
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
          )}

          {/* Chat Input */}
          <div className="studio-input-bar">
            <input
              id="copilot-studio-input"
              type="text"
              placeholder="Ask about stockouts, suppliers, shipments…"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              className="copilot-input"
              disabled={loading}
            />
            <button
              id="send-studio-msg-btn"
              className="btn btn-purple"
              onClick={() => handleSend()}
              disabled={loading || !prompt.trim()}
            >
              <Send size={15} />
            </button>
          </div>
        </div>

        {/* Right Column: Live Telemetry & Inspector */}
        <div className="glass-panel copilot-telemetry-window">
          <div className="panel-header">
            <div className="panel-title-group">
              <Terminal size={16} />
              <h3>Data used</h3>
            </div>
          </div>

          {activeEvidence ? (
            <div className="telemetry-details">
              <div className="evidence-section">
                <span className="section-label">Tools</span>
                <span className="badge badge-info mono">{activeEvidence.tool}</span>
              </div>

              <div className="evidence-section mt-2">
                <span className="section-label">Reasoning</span>
                <p className="thought-text text-muted">{activeEvidence.thought}</p>
              </div>

              <div className="evidence-section mt-3">
                <span className="section-label">Raw output</span>
                <pre className="evidence-json-block mono">
                  {JSON.stringify(activeEvidence.evidence, null, 2)}
                </pre>
              </div>
            </div>
          ) : (
            <div className="empty-telemetry-box">
              <Cpu size={22} color="#94A3B8" />
              <p>The tool calls and raw data behind each answer will appear here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
