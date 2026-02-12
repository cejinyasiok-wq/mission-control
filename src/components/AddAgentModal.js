import { h, uid, toast } from '../utils/dom.js';
import { store } from '../store/Store.js';
import { bus } from '../utils/eventBus.js';

export function AddAgentModal() {
  const el = h('div', {
    class: 'fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm',
    onClick: (e) => { if (e.target === el) close(); },
  });

  el.innerHTML = `
    <div class="panel w-full max-w-md mx-4 animate-[fade-in_0.2s_ease-out]">
      <div class="panel-header">
        <span>Add Custom Agent</span>
        <button class="btn btn-ghost btn-sm" id="modal-close">×</button>
      </div>
      <form class="p-4 flex flex-col gap-3" id="agent-form">
        <div>
          <label class="text-xs text-text-muted mb-1 block">Name</label>
          <input class="input" id="agent-name" placeholder="Agent name" required />
        </div>
        <div>
          <label class="text-xs text-text-muted mb-1 block">Role</label>
          <input class="input" id="agent-role" placeholder="e.g., Research Assistant" />
        </div>
        <div class="flex gap-3">
          <div class="flex-1">
            <label class="text-xs text-text-muted mb-1 block">Emoji</label>
            <input class="input" id="agent-emoji" placeholder="🤖" maxlength="4" />
          </div>
          <div class="flex-1">
            <label class="text-xs text-text-muted mb-1 block">Color</label>
            <input type="color" class="input h-9 p-1 cursor-pointer" id="agent-color" value="#3b82f6" />
          </div>
        </div>
        <div>
          <label class="text-xs text-text-muted mb-1 block">Gateway Agent ID (optional)</label>
          <input class="input" id="agent-gateway-id" placeholder="e.g., assistant" />
          <p class="text-[0.6rem] text-text-muted mt-1">Maps to an OpenClaw agent config. Leave blank for display-only.</p>
        </div>
        <div class="flex justify-end gap-2 mt-2">
          <button type="button" class="btn btn-ghost" id="modal-cancel">Cancel</button>
          <button type="submit" class="btn btn-primary">Add Agent</button>
        </div>
      </form>
    </div>
  `;

  function close() {
    el.remove();
  }

  el.querySelector('#modal-close').addEventListener('click', close);
  el.querySelector('#modal-cancel').addEventListener('click', close);

  el.querySelector('#agent-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = el.querySelector('#agent-name').value.trim();
    if (!name) return;

    const agents = store.get('agents') || [];
    const customAgents = store.get('customAgents') || [];
    const newAgent = {
      id: `custom_${uid()}`,
      name,
      role: el.querySelector('#agent-role').value.trim() || 'Custom Agent',
      emoji: el.querySelector('#agent-emoji').value.trim() || '🤖',
      color: el.querySelector('#agent-color').value,
      isCEO: false,
      isCustom: true,
      deskPosition: agents.filter(a => !a.isCEO).length,
      gatewayId: el.querySelector('#agent-gateway-id').value.trim() || null,
      status: 'sleeping',
      online: false,
      currentTask: null,
      sessions: [],
      skills: [],
    };

    store.set('agents', [...agents, newAgent]);
    store.set('customAgents', [...customAgents, newAgent]);
    toast(`${newAgent.name} added to the office`, 'success');
    close();
  });

  return el;
}

// Listen for open modal events
bus.on('modal:addAgent', () => {
  const root = document.getElementById('modal-root');
  if (root) {
    root.replaceChildren();
    root.appendChild(AddAgentModal());
  }
});
