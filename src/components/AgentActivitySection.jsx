import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { fetchAgentActivity } from '../services/findlyService';

const AGENT_STATUS_BADGES = {
  completed: 'bg-[#701C35] text-[#FFFFFF] border-[#701C35]',
  awaiting_user: 'bg-[#FFF8E5] text-[#2B1720] border-[#F5C542]',
  pending: 'bg-[#F8F0F3] text-[#75636B] border-[#E8DDE1]',
  skipped: 'bg-[#FFFFFF] text-[#75636B] border-[#E8DDE1]',
  failed: 'bg-[#501226] text-[#FFFFFF] border-[#501226]',
  idle: 'bg-[#F8F0F3] text-[#75636B] border-[#E8DDE1]',
};

const AGENT_STATUS_LABELS = {
  completed: 'Completed',
  awaiting_user: 'Awaiting Action',
  pending: 'Pending',
  skipped: 'Skipped',
  failed: 'Failed',
  idle: 'Idle',
};

export default function AgentActivitySection() {
  const [activity, setActivity] = useState({
    ok: true,
    workflowStages: [
      'New Report',
      'Image Analysis',
      'Matching',
      'Ownership Verification',
      'Notification',
      'Recovery',
    ],
    agentRoster: [],
    runs: [],
    error: null,
  });
  const [loading, setLoading] = useState(true);

  const loadActivity = useCallback(async () => {
    setLoading(true);
    const data = await fetchAgentActivity();
    setActivity(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  const latestRun = activity.runs[0] || null;

  return (
    <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#701C35] flex items-center gap-2">
            <Bot className="w-5 h-5 text-[#701C35]" />
            Agent Activity
          </h2>
          <p className="text-xs text-[#75636B]">
            Live execution trace from the backend Coordinator Agent and specialized sub-agents.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
              activity.ok
                ? 'bg-[#FFF8E5] text-[#701C35] border-[#F5C542]'
                : 'bg-[#F8F0F3] text-[#701C35] border-[#701C35]/40'
            }`}
          >
            {activity.ok ? 'Backend Coordinator Connected' : 'Backend Coordinator Offline'}
          </span>
          <button
            type="button"
            onClick={loadActivity}
            disabled={loading}
            className="btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* 6-Stage Workflow Pipeline */}
      <div className="flex flex-wrap items-center gap-2 bg-[#F8F0F3] border border-[#E8DDE1] rounded-xl p-3">
        {activity.workflowStages.map((stage, idx) => {
          const stageAgent = latestRun?.agents?.find((a) => a.stage === stage);
          const isCompleted = stageAgent?.status === 'completed';
          const isCurrent = latestRun?.currentStage === stage;

          return (
            <div key={stage} className="flex items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                  isCompleted
                    ? 'bg-[#701C35] text-[#FFFFFF] border-[#701C35]'
                    : isCurrent
                      ? 'bg-[#F5C542] text-[#2B1720] border-[#E4B52E]'
                      : 'bg-[#FFFFFF] text-[#75636B] border-[#E8DDE1]'
                }`}
              >
                {stage}
              </span>
              {idx < activity.workflowStages.length - 1 && (
                <ArrowRight className="w-3.5 h-3.5 text-[#75636B]" />
              )}
            </div>
          );
        })}
      </div>

      {activity.error && (
        <div className="rounded-xl bg-[#F8F0F3] border border-[#701C35]/40 p-3.5 text-xs text-[#701C35] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{activity.error}</span>
        </div>
      )}

      {!loading && activity.runs.length === 0 ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-[#FFF8E5] border border-[#F5C542] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-[#2B1720] space-y-1">
              <p className="font-bold text-[#701C35]">No backend agent runs recorded yet</p>
              <p>
                Findly only displays actual backend Coordinator runs. Submit a Lost or Found report
                to run Image Analysis, Matching, Ownership Verification, and Notification agents.
              </p>
            </div>
            <Link
              to="/report-lost"
              className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0"
            >
              Submit Report
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {activity.agentRoster.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {activity.agentRoster.map((agent) => (
                <div
                  key={agent.name}
                  className="rounded-xl border border-[#E8DDE1] bg-[#FFFFFF] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#701C35]">{agent.name}</p>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${AGENT_STATUS_BADGES.idle}`}
                    >
                      Idle
                    </span>
                  </div>
                  <p className="text-[11px] text-[#75636B]">{agent.responsibility}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {activity.runs.slice(0, 3).map((run) => (
            <div
              key={run.id}
              className="rounded-2xl border border-[#E8DDE1] bg-[#FFFFFF] p-5 space-y-4"
            >
              {/* Run Header + Match Result */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#E8DDE1]">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-[#75636B]">{run.id}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F5C542] text-[#2B1720] text-[11px] font-bold">
                      Stage: {run.currentStage}
                    </span>
                    <span className="text-xs font-semibold text-[#701C35]">
                      {run.itemId} · {run.itemTitle}
                    </span>
                  </div>
                  {run.matchResult && (
                    <p className="text-xs text-[#75636B] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#701C35]" />
                      <span className="font-semibold text-[#2B1720]">Match Result:</span>
                      {run.matchResult.confidence !== null
                        ? `${run.matchResult.matchId} (${run.matchResult.confidence}% confidence${
                            run.matchResult.isDemo ? ' · Demo' : ''
                          })`
                        : run.matchResult.summary}
                    </p>
                  )}
                </div>

                <span className="text-[11px] text-[#75636B] inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#701C35]" />
                  Updated {new Date(run.updatedAt).toLocaleTimeString()}
                </span>
              </div>

              {/* Agent Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {run.agents.map((agent, idx) => (
                  <div
                    key={`${run.id}-${agent.name}-${idx}`}
                    className="rounded-xl border border-[#E8DDE1] bg-[#F8F0F3]/50 p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#701C35]">{agent.name}</p>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#75636B]">
                          {agent.stage}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
                          AGENT_STATUS_BADGES[agent.status] || AGENT_STATUS_BADGES.pending
                        }`}
                      >
                        {AGENT_STATUS_LABELS[agent.status] || agent.status}
                      </span>
                    </div>

                    <p className="text-xs text-[#2B1720]">{agent.currentTask}</p>

                    {agent.error && (
                      <p className="text-[11px] text-[#701C35] bg-[#FFFFFF] border border-[#701C35]/40 rounded-lg p-2">
                        Error: {agent.error}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {/* Completed Actions */}
              <div className="rounded-xl bg-[#FFF8E5] border border-[#F5C542] p-3.5 space-y-1.5">
                <p className="text-xs font-bold text-[#701C35] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#701C35]" />
                  Completed Actions ({run.completedActions?.length || 0})
                </p>
                {run.completedActions?.length > 0 ? (
                  <ul className="text-xs text-[#2B1720] space-y-1 list-disc pl-4">
                    {run.completedActions.map((action, idx) => (
                      <li key={idx}>{action}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[#75636B]">No actions completed in this run yet.</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
