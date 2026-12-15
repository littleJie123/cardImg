let workflow: WorkflowClient | null = null;
let selectedActionId: string | null = null;
let dragPayload: { kind: 'catalog'; key: string } | { kind: 'action'; fromIndex: number; actionId: string } | null = null;
let skipNextCardClick = false;
let running = false;
const actionStatus: { [id: string]: 'unrun' | 'running' | 'ran' | 'error' } = {};

function fileParamToText(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map(item => String(item)).filter(Boolean).join('\n');
  }
  return value == null ? '' : String(value);
}

function parseFileBoxValue(text: string): string[] {
  return text.split(/\r?\n/).map(item => item.trim()).filter(Boolean);
}

function firstPath(value: string): string | undefined {
  const files = parseFileBoxValue(value);
  return files[0];
}

function persistShape(source: WorkflowClient) {
  return {
    id: source.id,
    name: source.name,
    actions: source.actions.map(action => ({
      id: action.id,
      imageActionKey: action.imageActionKey,
      param: action.param
    }))
  };
}

function escapeAttr(text: string) {
  return String(text).replace(/[&<>"']/g, (char) => {
    const map: { [key: string]: string } = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return map[char];
  });
}

async function updateActionParam(name: string, value: string | boolean | string[]) {
  if (!workflow) return;
  const current = workflow.actions.find(item => item.id === selectedActionId);
  if (!current) return;
  current.param = current.param || {};
  current.param[name] = value;
  await window.api.saveWorkflowCache(persistShape(workflow));
}

function prependLog(message: string, level: 'log' | 'error' = 'log') {
  const logs = document.getElementById('logs');
  if (!logs) return;
  const line = document.createElement('div');
  line.textContent = message;
  if (level === 'error') {
    line.classList.add('log-error');
  }
  logs.insertBefore(line, logs.firstChild);
}

function statusClass(actionId: string) {
  const status = actionStatus[actionId] || 'unrun';
  return `status-${status}`;
}

function switchTab(tab: 'system' | 'props') {
  document.querySelectorAll('.tab-btn').forEach((button) => {
    button.classList.toggle('active', (button as HTMLElement).dataset.tab === tab);
  });
  document.getElementById('tab-system')?.classList.toggle('active', tab === 'system');
  document.getElementById('tab-props')?.classList.toggle('active', tab === 'props');
}

function getDropIndex(listEl: HTMLElement, x: number, y: number): number {
  const cards = Array.from(listEl.querySelectorAll<HTMLElement>('.action-card'));
  if (cards.length === 0) return 0;

  for (let i = 0; i < cards.length; i++) {
    const rect = cards[i].getBoundingClientRect();
    if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
      return x < rect.left + rect.width / 2 ? i : i + 1;
    }
  }

  let bestIndex = cards.length;
  let bestScore = Infinity;
  cards.forEach((card, i) => {
    const rect = card.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const score = Math.hypot(x - cx, y - cy);
    if (score < bestScore) {
      bestScore = score;
      bestIndex = x < cx ? i : i + 1;
    }
  });
  return bestIndex;
}

function clearDropMarks(listEl: HTMLElement) {
  listEl.classList.remove('drag-over');
  listEl.querySelectorAll('.drop-before, .drop-after, .dragging').forEach((el) => {
    el.classList.remove('drop-before', 'drop-after', 'dragging');
  });
}

function isPointOutsideActionList(x: number, y: number) {
  const list = document.getElementById('action-list');
  if (!list) return true;
  const rect = list.getBoundingClientRect();
  return x < rect.left || x > rect.right || y < rect.top || y > rect.bottom;
}

async function removeActionById(actionId: string) {
  if (!workflow) return;
  workflow.actions = workflow.actions.filter(action => action.id !== actionId);
  delete actionStatus[actionId];
  if (selectedActionId === actionId) {
    selectedActionId = null;
    renderProps();
  }
  await window.api.saveWorkflowCache(persistShape(workflow));
  renderActions();
}

function markDropIndex(listEl: HTMLElement, index: number) {
  const cards = Array.from(listEl.querySelectorAll<HTMLElement>('.action-card'));
  cards.forEach((card) => card.classList.remove('drop-before', 'drop-after'));
  if (cards.length === 0) return;
  if (index >= cards.length) {
    cards[cards.length - 1].classList.add('drop-after');
  } else {
    cards[index].classList.add('drop-before');
  }
}

function renderActions() {
  const list = document.getElementById('action-list');
  if (!list || !workflow) return;

  if (workflow.actions.length === 0) {
    list.innerHTML = '<div class="empty-hint">把右侧步骤拖到这里</div>';
    return;
  }

  list.innerHTML = workflow.actions.map((action, index) => `
    <div class="action-card ${statusClass(action.id)} ${action.id === selectedActionId ? 'selected' : ''}" draggable="true" data-action-id="${action.id}" data-index="${index}">
      <div class="action-card-head">
        <span class="action-index">${index + 1}</span>
        <span class="action-name">${action.name}</span>
      </div>
      <button type="button" class="btn-delete-action" data-delete-id="${action.id}">删除</button>
    </div>
  `).join('');

  list.querySelectorAll<HTMLElement>('.action-card').forEach((card) => {
    card.addEventListener('dragstart', (event) => {
      if ((event.target as HTMLElement).closest('.btn-delete-action')) {
        event.preventDefault();
        return;
      }
      const fromIndex = Number(card.dataset.index);
      const actionId = card.dataset.actionId || '';
      dragPayload = { kind: 'action', fromIndex, actionId };
      skipNextCardClick = true;
      card.classList.add('dragging');
      event.dataTransfer?.setData('text/plain', JSON.stringify(dragPayload));
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
      }
    });

    card.addEventListener('dragend', async (event) => {
      const payload = dragPayload;
      const listEl = list;
      document.body.classList.remove('removing-action');
      clearDropMarks(listEl);

      if (payload?.kind === 'action' && payload.actionId && isPointOutsideActionList(event.clientX, event.clientY)) {
        const cancelledAtOrigin = event.clientX === 0 && event.clientY === 0;
        if (!cancelledAtOrigin) {
          await removeActionById(payload.actionId);
        }
      }
      dragPayload = null;
    });

    card.addEventListener('click', (event) => {
      if ((event.target as HTMLElement).closest('.btn-delete-action')) return;
      if (skipNextCardClick) {
        skipNextCardClick = false;
        return;
      }
      selectedActionId = card.dataset.actionId || null;
      renderActions();
      renderProps();
      switchTab('props');
    });
  });

  list.querySelectorAll<HTMLButtonElement>('.btn-delete-action').forEach((button) => {
    button.addEventListener('click', async () => {
      const actionId = button.dataset.deleteId;
      if (actionId) {
        await removeActionById(actionId);
      }
    });
  });
}

function renderProps() {
  const panel = document.getElementById('tab-props');
  if (!panel || !workflow) return;

  const action = workflow.actions.find(item => item.id === selectedActionId);
  if (!action) {
    panel.innerHTML = '<div class="empty-hint">请选择左侧的一个步骤</div>';
    return;
  }

    const fields = (action.metas || []).map((meta) => {
    const value = action.param?.[meta.name] ?? meta.defValue ?? '';
    const kind = meta.controlType || 'input';
    if (kind === 'file' || kind === 'folder') {
      const buttonLabel = kind === 'folder' ? '选择文件夹' : '选择文件';
      const displayValue = kind === 'file' ? fileParamToText(value) : String(value ?? '');
      const control = kind === 'file'
        ? `<textarea data-param-name="${escapeAttr(meta.name)}" data-file-list="true" placeholder="请选择一个或多个文件" readonly>${escapeAttr(displayValue)}</textarea>`
        : `<input data-param-name="${escapeAttr(meta.name)}" value="${escapeAttr(displayValue)}" placeholder="请选择文件夹" readonly>`;
      return `
        <div class="prop-field">
          <label>${escapeAttr(meta.label)}</label>
          <div class="path-picker">
            ${control}
            <button type="button" data-picker-kind="${kind}" data-param-name="${escapeAttr(meta.name)}">${buttonLabel}</button>
          </div>
        </div>
      `;
    }

    if (kind === 'checkbox') {
      const checked = value === true || value === 'true';
      return `
        <div class="prop-field prop-checkbox">
          <label>
            <input type="checkbox" data-param-name="${escapeAttr(meta.name)}" ${checked ? 'checked' : ''}>
            <span>${escapeAttr(meta.label)}</span>
          </label>
        </div>
      `;
    }

    return `
      <div class="prop-field">
        <label>${escapeAttr(meta.label)}</label>
        <input data-param-name="${escapeAttr(meta.name)}" value="${escapeAttr(value)}">
      </div>
    `;
  }).join('');

  panel.innerHTML = `
    <div class="catalog-item">
      <strong>${escapeAttr(action.name)}</strong>
      <span>${escapeAttr(action.imageActionKey)}</span>
    </div>
    ${fields || '<div class="empty-hint">这个步骤没有可配置属性</div>'}
  `;

  panel.querySelectorAll<HTMLInputElement>('input[data-param-name]').forEach((input) => {
    if (input.readOnly) return;
    const persist = async () => {
      if (input.type === 'checkbox') {
        await updateActionParam(input.dataset.paramName as string, input.checked);
        return;
      }
      await updateActionParam(input.dataset.paramName as string, input.value);
    };
    input.addEventListener('change', persist);
    if (input.type !== 'checkbox') {
      input.addEventListener('input', persist);
    }
  });

  panel.querySelectorAll<HTMLButtonElement>('[data-picker-kind]').forEach((button) => {
    button.addEventListener('click', async () => {
      const kind = button.dataset.pickerKind as 'file' | 'folder';
      const paramName = button.dataset.paramName as string;
      const field = panel.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-param-name="${paramName}"]`);
      const result = await window.api.selectPath({
        kind,
        defaultPath: firstPath(field?.value || '') || undefined
      });
      if (!result.success || !field) return;
      if (kind === 'file') {
        const paths = result.paths && result.paths.length > 0
          ? result.paths
          : (result.path ? [result.path] : []);
        if (paths.length === 0) return;
        field.value = paths.join('\n');
        await updateActionParam(paramName, paths);
        return;
      }
      if (!result.path) return;
      field.value = result.path;
      await updateActionParam(paramName, result.path);
    });
  });
}

async function renderCatalog() {
  const panel = document.getElementById('tab-system');
  if (!panel) return;
  const catalog = await window.api.getActionCatalog();
  panel.innerHTML = catalog.map(item => `
    <div class="catalog-item" draggable="true" data-key="${item.key}">
      <strong>${item.name}</strong>
      <span>${item.key}</span>
    </div>
  `).join('');

  panel.querySelectorAll<HTMLElement>('.catalog-item').forEach((item) => {
    item.addEventListener('dragstart', (event) => {
      const key = item.dataset.key || '';
      dragPayload = { kind: 'catalog', key };
      event.dataTransfer?.setData('text/plain', JSON.stringify(dragPayload));
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'copy';
      }
    });
    item.addEventListener('dragend', () => {
      dragPayload = null;
      document.body.classList.remove('removing-action');
      const list = document.getElementById('action-list');
      if (list) clearDropMarks(list);
    });
  });
}

function bindActionListDrop() {
  const list = document.getElementById('action-list');
  if (!list) return;

  document.addEventListener('dragover', (event) => {
    if (dragPayload?.kind !== 'action') {
      document.body.classList.remove('removing-action');
      return;
    }
    document.body.classList.toggle('removing-action', isPointOutsideActionList(event.clientX, event.clientY));
  });

  list.addEventListener('dragover', (event) => {
    if (!dragPayload) return;
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = dragPayload.kind === 'catalog' ? 'copy' : 'move';
    }
    list.classList.add('drag-over');
    document.body.classList.remove('removing-action');
    markDropIndex(list, getDropIndex(list, event.clientX, event.clientY));
  });

  list.addEventListener('dragleave', (event) => {
    if (!list.contains(event.relatedTarget as Node)) {
      clearDropMarks(list);
    }
  });

  list.addEventListener('drop', async (event) => {
    event.preventDefault();
    if (!workflow || !dragPayload) {
      clearDropMarks(list);
      return;
    }

    const index = getDropIndex(list, event.clientX, event.clientY);
    const payload = dragPayload;
    dragPayload = null;
    document.body.classList.remove('removing-action');
    clearDropMarks(list);

    if (payload.kind === 'catalog') {
      workflow = await window.api.addWorkflowAction({
        id: workflow.id,
        imageActionKey: payload.key,
        index
      });
    } else {
      workflow = await window.api.moveWorkflowAction({
        id: workflow.id,
        fromIndex: payload.fromIndex,
        toIndex: index
      });
    }

    renderActions();
    renderProps();
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  const id = new URLSearchParams(window.location.search).get('id');
  const nameInput = document.getElementById('workflow-name') as HTMLInputElement | null;

  document.querySelectorAll<HTMLButtonElement>('.tab-btn').forEach((button) => {
    button.addEventListener('click', () => {
      switchTab(button.dataset.tab as 'system' | 'props');
    });
  });

  bindActionListDrop();

  document.getElementById('btn-close')?.addEventListener('click', async () => {
    const currentId = workflow?.id || id;
    if (currentId && typeof window.api.discardWorkflowCache === 'function') {
      await window.api.discardWorkflowCache(currentId);
    }
    window.location.href = 'index.html';
  });

  if (!id) {
    document.getElementById('action-list')!.innerHTML = '<div class="empty-hint">缺少工作流 id</div>';
    return;
  }

  try {
    workflow = await window.api.getWorkflow(id);
  } catch (error: any) {
    document.getElementById('action-list')!.innerHTML = `<div class="empty-hint">加载工作流失败: ${error?.message || '未知错误'}</div>`;
    return;
  }

  if (!workflow) {
    document.getElementById('action-list')!.innerHTML = '<div class="empty-hint">未找到工作流</div>';
    return;
  }

  if (nameInput) {
    nameInput.value = workflow.name;
    nameInput.addEventListener('input', async () => {
      if (!workflow) return;
      workflow.name = nameInput.value;
      await window.api.saveWorkflowCache(persistShape(workflow));
    });
  }

  document.getElementById('btn-save')?.addEventListener('click', async () => {
    if (!workflow) return;
    await window.api.saveWorkflow(persistShape(workflow));
  });

  window.api.onWorkflowEvent((event) => {
    if (event.message && (event.type === 'log' || event.type === 'error')) {
      prependLog(event.message, event.type === 'error' ? 'error' : 'log');
    }
    if (event.actionId && event.runState) {
      actionStatus[event.actionId] = event.runState;
      renderActions();
    }
  });

  document.getElementById('btn-run')?.addEventListener('click', async () => {
    if (!workflow || running) return;
    if (workflow.actions.length === 0) {
      prependLog('工作流没有步骤，无法运行', 'error');
      return;
    }

    running = true;
    const runButton = document.getElementById('btn-run') as HTMLButtonElement | null;
    if (runButton) runButton.disabled = true;

    const selected = workflow.actions.find(item => item.id === selectedActionId);
    if (selected) {
      selected.param = selected.param || {};
      document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('#tab-props [data-param-name]').forEach((input) => {
        const name = input.dataset.paramName;
        if (!name) return;
        if (input instanceof HTMLInputElement && input.type === 'checkbox') {
          selected.param[name] = input.checked;
          return;
        }
        if (input.dataset.fileList === 'true') {
          selected.param[name] = parseFileBoxValue(input.value);
          return;
        }
        selected.param[name] = input.value;
      });
    }

    try {
      await window.api.saveWorkflowCache(persistShape(workflow));
      const result = await window.api.startWorkflow(workflow.id);
      if (!result.success && result.error && result.error !== '参数检查未通过') {
        prependLog(`运行失败: ${result.error}`, 'error');
      } else if (result.success) {
        prependLog('工作流运行完成');
      }
    } catch (error: any) {
      prependLog(`运行失败: ${error?.message || '未知错误'}`, 'error');
    } finally {
      running = false;
      if (runButton) runButton.disabled = false;
    }
  });

  renderActions();
  try {
    await renderCatalog();
  } catch (error) {
    console.error('Failed to load action catalog', error);
  }
});
