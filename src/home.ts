function $(id: string) {
  return document.getElementById(id);
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (char) => {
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

document.addEventListener('DOMContentLoaded', () => {
  const modal = $('create-modal');
  const errorEl = $('create-modal-error');
  const openBtn = $('btn-create');
  const cancelBtn = $('create-modal-cancel');
  const searchInput = $('search-input') as HTMLInputElement | null;
  const deleteModal = $('delete-modal');
  const deleteText = $('delete-modal-text');
  let pendingDeleteId: string | null = null;

  function openModal() {
    if (errorEl) {
      errorEl.style.display = 'none';
      errorEl.textContent = '';
    }
    modal?.classList.add('open');
  }

  function closeModal() {
    modal?.classList.remove('open');
  }

  function openDeleteModal(id: string, name: string) {
    pendingDeleteId = id;
    if (deleteText) {
      deleteText.textContent = `确定要删除「${name}」吗？`;
    }
    deleteModal?.classList.add('open');
  }

  function closeDeleteModal() {
    pendingDeleteId = null;
    deleteModal?.classList.remove('open');
  }

  async function refreshList() {
    const list = $('workflow-list');
    const addCard = $('btn-create');
    if (!list || !addCard || !window.api || typeof window.api.listWorkflows !== 'function') {
      return;
    }

    const keyword = searchInput?.value.trim() || '';
    const workflows = await window.api.listWorkflows(keyword || undefined);
    list.querySelectorAll('.card:not(.card-add)').forEach((card) => card.remove());

    workflows.forEach((workflow) => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <h3 title="${escapeHtml(workflow.name)}">${escapeHtml(workflow.name)}</h3>
        <div class="card-actions">
          <button class="btn btn-enter" type="button" data-enter-id="${workflow.id}">进入</button>
          <button class="btn btn-delete" type="button" data-delete-id="${workflow.id}" data-delete-name="${escapeHtml(workflow.name)}">删除</button>
        </div>
      `;
      list.appendChild(card);
    });
  }

  openBtn?.addEventListener('click', openModal);
  cancelBtn?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  $('workflow-list')?.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const enterId = target.closest<HTMLElement>('[data-enter-id]')?.dataset.enterId;
    if (enterId) {
      window.location.href = `workflow-detail.html?id=${encodeURIComponent(enterId)}`;
      return;
    }

    const deleteBtn = target.closest<HTMLButtonElement>('[data-delete-id]');
    if (deleteBtn?.dataset.deleteId) {
      openDeleteModal(deleteBtn.dataset.deleteId, deleteBtn.dataset.deleteName || '这个工作流');
    }
  });

  $('btn-search')?.addEventListener('click', () => {
    refreshList();
  });
  searchInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      refreshList();
    }
  });

  $('delete-cancel')?.addEventListener('click', closeDeleteModal);
  deleteModal?.addEventListener('click', (event) => {
    if (event.target === deleteModal) {
      closeDeleteModal();
    }
  });
  $('delete-confirm')?.addEventListener('click', async () => {
    if (!pendingDeleteId || typeof window.api.deleteWorkflow !== 'function') {
      closeDeleteModal();
      return;
    }
    await window.api.deleteWorkflow(pendingDeleteId);
    closeDeleteModal();
    await refreshList();
  });

  document.querySelectorAll<HTMLButtonElement>('.choice-btn').forEach((button) => {
    button.addEventListener('click', async () => {
      const type = button.dataset.type as 'file' | 'directory';
      if (!window.api || typeof window.api.createWorkflow !== 'function') {
        if (errorEl) {
          errorEl.style.display = 'block';
          errorEl.textContent = '工作流接口未就绪。请重新编译后再启动应用。';
        }
        return;
      }

      try {
        const result = await window.api.createWorkflow(type);
        window.location.href = `workflow-detail.html?id=${encodeURIComponent(result.id)}`;
      } catch (error: any) {
        if (errorEl) {
          errorEl.style.display = 'block';
          errorEl.textContent = error?.message || '新建工作流失败';
        }
      }
    });
  });

  refreshList();
});
