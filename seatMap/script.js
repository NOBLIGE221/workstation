// 全局变量
let isAdmin = false;
let workstations = [];
let currentZoom = 1;
let isDragging = false;
let dragStart = { x: 0, y: 0 };
let mapOffset = { x: 0, y: 0 };
let isEditMode = false;
let selectedWorkstation = null;

// DOM元素
const elements = {
    // 导航相关
    navTabs: document.querySelectorAll('.nav-tab'),
    userBtn: document.getElementById('userBtn'),
    userDropdown: document.getElementById('userDropdown'),
    toggleAdmin: document.getElementById('toggleAdmin'),
    userName: document.getElementById('userName'),
    
    // 地图相关
    mapWrapper: document.getElementById('mapWrapper'),
    floorPlan: document.getElementById('floorPlan'),
    workstationOverlay: document.getElementById('workstationOverlay'),
    searchInput: document.getElementById('searchInput'),
    searchBtn: document.getElementById('searchBtn'),
    statusFilter: document.getElementById('statusFilter'),
    deptFilter: document.getElementById('deptFilter'),
    resetView: document.getElementById('resetView'),
    editMode: document.getElementById('editMode'),
    
    // 管理相关
    addWorkstation: document.getElementById('addWorkstation'),
    importData: document.getElementById('importData'),
    exportDataAdmin: document.getElementById('exportDataAdmin'),
    batchUpdate: document.getElementById('batchUpdate'),
    workstationTableBody: document.getElementById('workstationTableBody'),
    
    // 模态框相关
    workstationModal: document.getElementById('workstationModal'),
    modalTitle: document.getElementById('modalTitle'),
    modalClose: document.getElementById('modalClose'),
    modalCancel: document.getElementById('modalCancel'),
    modalSave: document.getElementById('modalSave'),
    workstationForm: document.getElementById('workstationForm'),
    wsId: document.getElementById('wsId'),
    wsStatus: document.getElementById('wsStatus'),
    wsUser: document.getElementById('wsUser'),
    wsDept: document.getElementById('wsDept'),
    
    // 批量更新模态框相关
    batchUpdateModal: document.getElementById('batchUpdateModal'),
    batchModalClose: document.getElementById('batchModalClose'),
    batchModalCancel: document.getElementById('batchModalCancel'),
    batchModalConfirm: document.getElementById('batchModalConfirm'),
    batchStatusFilter: document.getElementById('batchStatusFilter'),
    batchDeptFilter: document.getElementById('batchDeptFilter'),
    batchUserFilter: document.getElementById('batchUserFilter'),
    batchIdStart: document.getElementById('batchIdStart'),
    batchIdEnd: document.getElementById('batchIdEnd'),
    applyFilter: document.getElementById('applyFilter'),
    filteredCount: document.getElementById('filteredCount'),
    filteredWorkstations: document.getElementById('filteredWorkstations'),
    batchUpdateStatus: document.getElementById('batchUpdateStatus'),
    batchUpdateDept: document.getElementById('batchUpdateDept'),
    batchUpdateUser: document.getElementById('batchUpdateUser'),
    batchUpdateDeptClear: document.getElementById('batchUpdateDeptClear'),
    
    // 提示相关
    toast: document.getElementById('toast'),
    loading: document.getElementById('loading')
};

// 初始化系统
function init() {
    loadWorkstations();
    setupEventListeners();
    showWelcomeMessage();
    updateUI();
    
    // 确保地图正确加载后初始化变换
    elements.floorPlan.onload = () => {
        updateWorkstationOverlayTransform();
    };
}

// 设置事件监听器
function setupEventListeners() {
    // 导航切换
    elements.navTabs.forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });
    
    // 用户菜单
    elements.userBtn.addEventListener('click', toggleUserDropdown);
    elements.toggleAdmin.addEventListener('click', toggleAdminMode);
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.nav-user')) {
            elements.userDropdown.classList.remove('show');
        }
    });
    
    // 搜索和筛选
    elements.searchBtn.addEventListener('click', performSearch);
    elements.searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
    });
    elements.statusFilter.addEventListener('change', filterWorkstations);
    elements.deptFilter.addEventListener('change', filterWorkstations);
    
    // 地图控制
    elements.resetView.addEventListener('click', resetMapView);
    elements.editMode.addEventListener('click', toggleEditMode);
    
    // 地图交互
    setupMapInteractions();
    
    // 管理功能
    elements.addWorkstation.addEventListener('click', showAddWorkstationModal);
    elements.importData.addEventListener('click', importWorkstationData);
    elements.exportDataAdmin.addEventListener('click', exportWorkstationData);
    elements.batchUpdate.addEventListener('click', showBatchUpdateModal);
    
    // 模态框
    elements.modalClose.addEventListener('click', closeModal);
    elements.modalCancel.addEventListener('click', closeModal);
    elements.modalSave.addEventListener('click', saveWorkstation);
    
    // 批量更新模态框
    elements.batchModalClose.addEventListener('click', closeBatchModal);
    elements.batchModalCancel.addEventListener('click', closeBatchModal);
    elements.batchModalConfirm.addEventListener('click', confirmBatchUpdate);
    elements.applyFilter.addEventListener('click', applyBatchFilter);
    
    // 点击外部关闭模态框
    window.addEventListener('click', (e) => {
        if (e.target === elements.workstationModal) {
            closeModal();
        }
        if (e.target === elements.batchUpdateModal) {
            closeBatchModal();
        }
    });
}

// 切换标签页
function switchTab(tabName) {
    // 更新导航标签状态
    elements.navTabs.forEach(tab => {
        tab.classList.toggle('active', tab.dataset.tab === tabName);
    });
    
    // 切换模块显示
    document.querySelectorAll('.module-container').forEach(module => {
        module.classList.toggle('active', module.id === `${tabName}Module`);
    });
    
    // 如果切换到地图模块，重新渲染工位
    if (tabName === 'map') {
        renderWorkstations();
    }
}

// 切换用户下拉菜单
function toggleUserDropdown() {
    elements.userDropdown.classList.toggle('show');
}

// 切换管理员模式
function toggleAdminMode() {
    if (!isAdmin) {
        // 进入管理员模式时需要密码
        const pwd = prompt('请输入管理员密码：');
        if (pwd !== 'ringconn') {
            showToast('密码错误，无法进入管理员模式', 'error');
            return;
        }
    }
    isAdmin = !isAdmin;
    document.body.classList.toggle('admin-mode', isAdmin);
    elements.userName.textContent = isAdmin ? '管理员' : '普通用户';
    elements.userDropdown.classList.remove('show');
    updateUI();
    showToast(isAdmin ? '已切换到管理员模式' : '已切换到普通用户模式', 'info');
}

// 更新UI状态
function updateUI() {
    const adminElements = document.querySelectorAll('.admin-only');
    adminElements.forEach(el => {
        el.style.display = isAdmin ? 'flex' : 'none';
    });
    // 数据管理界面权限控制
    const adminModule = document.getElementById('adminModule');
    if (adminModule) {
        adminModule.style.display = isAdmin ? 'block' : 'none';
    }
    // 更新编辑模式按钮状态
    if (elements.editMode) {
        elements.editMode.classList.toggle('active', isEditMode);
    }
}

// 加载工位数据
function loadWorkstations() {
    const saved = localStorage.getItem('workstations');
    if (saved) {
        workstations = JSON.parse(saved);
    } else {
        // 初始化示例数据
        workstations = [
            { id: 'A01', status: '空闲', user: '', dept: '', x: 100, y: 100, updatedAt: new Date().toISOString() },
            { id: 'A02', status: '占用', user: '张三', dept: '技术部', x: 150, y: 100, updatedAt: new Date().toISOString() },
            { id: 'A03', status: '维护中', user: '', dept: '', x: 200, y: 100, updatedAt: new Date().toISOString() },
            { id: 'B01', status: '空闲', user: '', dept: '', x: 100, y: 150, updatedAt: new Date().toISOString() },
            { id: 'B02', status: '占用', user: '李四', dept: '产品部', x: 150, y: 150, updatedAt: new Date().toISOString() }
        ];
        saveWorkstations();
    }
    renderWorkstations();
    renderWorkstationTable();
}

// 保存工位数据
function saveWorkstations() {
    localStorage.setItem('workstations', JSON.stringify(workstations));
}

// 渲染工位地图
function renderWorkstations() {
    elements.workstationOverlay.innerHTML = '';
    
    workstations.forEach(ws => {
        const workstation = document.createElement('div');
        workstation.className = `workstation ${ws.status === '空闲' ? 'free' : ws.status === '占用' ? 'occupied' : 'maintenance'}`;
        // 使用相对于背景图的绝对位置
        workstation.style.left = `${ws.x}px`;
        workstation.style.top = `${ws.y}px`;
        workstation.textContent = ws.id;
        workstation.dataset.id = ws.id;
        
        // 事件监听：单击为编辑，双击为删除（仅编辑模式下）
        workstation.addEventListener('click', () => {
            if (!(isEditMode && isAdmin)) {
                handleWorkstationClick(ws);
            }
        });
        workstation.addEventListener('dblclick', () => {
            if (isEditMode && isAdmin) {
                if (confirm(`确定要删除工位 ${ws.id} 吗？`)) {
                    deleteWorkstation(ws.id);
                }
            }
        });
        workstation.addEventListener('mouseenter', (e) => showWorkstationTooltip(e, ws));
        workstation.addEventListener('mouseleave', hideWorkstationTooltip);
        
        elements.workstationOverlay.appendChild(workstation);
    });
}

// 处理工位点击
function handleWorkstationClick(workstation) {
    if (isEditMode && isAdmin) {
        // 编辑模式：删除工位
        if (confirm(`确定要删除工位 ${workstation.id} 吗？`)) {
            deleteWorkstation(workstation.id);
        }
    } else {
        // 查看/编辑工位详情
        showWorkstationModal(workstation);
    }
}

// 显示工位提示框
function showWorkstationTooltip(event, workstation) {
    const tooltip = document.createElement('div');
    tooltip.className = 'workstation-tooltip';
    tooltip.innerHTML = `
        <div><strong>工位编号：</strong>${workstation.id}</div>
        <div><strong>状态：</strong>${workstation.status}</div>
        <div><strong>使用人员：</strong>${workstation.user || '无'}</div>
        <div><strong>所属部门：</strong>${workstation.dept || '无'}</div>
    `;
    
    document.body.appendChild(tooltip);
    
    // 计算工位点在页面中的实际位置
    const workstationElement = event.target;
    const rect = workstationElement.getBoundingClientRect();
    
    // 提示框位置相对于工位点中心
    tooltip.style.left = `${rect.left + rect.width / 2 - tooltip.offsetWidth / 2}px`;
    tooltip.style.top = `${rect.top - tooltip.offsetHeight - 10}px`;
    
    setTimeout(() => tooltip.classList.add('show'), 10);
}

// 隐藏工位提示框
function hideWorkstationTooltip() {
    const tooltip = document.querySelector('.workstation-tooltip');
    if (tooltip) {
        tooltip.remove();
    }
}

// 设置地图交互
function setupMapInteractions() {
    let isDragging = false;
    let startX, startY, startOffsetX, startOffsetY;
    let isDraggingWorkstation = false;
    let draggedWorkstation = null;
    let dragStartPos = { x: 0, y: 0 };
    
    // 鼠标滚轮缩放 - 仅缩放工位覆盖层，不缩放背景图
    elements.mapWrapper.addEventListener('wheel', (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        zoomWorkstationOverlay(delta);
    });
    
    // 鼠标拖拽 - 仅拖拽工位覆盖层，不拖拽背景图
    elements.mapWrapper.addEventListener('mousedown', (e) => {
        // 检查是否点击了工位点
        if (e.target.classList.contains('workstation')) {
            if (isEditMode && isAdmin) {
                // 编辑模式下可以拖拽工位
                isDraggingWorkstation = true;
                draggedWorkstation = e.target;
                dragStartPos = { x: e.clientX, y: e.clientY };
                e.preventDefault();
                return;
            }
        }
        
        // 普通地图拖拽
        if (e.target === elements.floorPlan || e.target === elements.workstationOverlay) {
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            startOffsetX = mapOffset.x;
            startOffsetY = mapOffset.y;
            elements.mapWrapper.style.cursor = 'grabbing';
        }
    });
    
    document.addEventListener('mousemove', (e) => {
        if (isDraggingWorkstation && draggedWorkstation) {
            // 拖拽工位点
            const deltaX = e.clientX - dragStartPos.x;
            const deltaY = e.clientY - dragStartPos.y;
            
            const currentX = parseFloat(draggedWorkstation.style.left) || 0;
            const currentY = parseFloat(draggedWorkstation.style.top) || 0;
            
            const newX = currentX + deltaX;
            const newY = currentY + deltaY;
            
            // 限制在背景图范围内，考虑工位大小（14px）
            const maxX = elements.floorPlan.offsetWidth - 14;
            const maxY = elements.floorPlan.offsetHeight - 14;
            
            draggedWorkstation.style.left = Math.max(0, Math.min(newX, maxX)) + 'px';
            draggedWorkstation.style.top = Math.max(0, Math.min(newY, maxY)) + 'px';
            
            dragStartPos = { x: e.clientX, y: e.clientY };
        } else if (isDragging) {
            // 拖拽地图
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
            mapOffset.x = startOffsetX + deltaX;
            mapOffset.y = startOffsetY + deltaY;
            updateWorkstationOverlayTransform();
        }
    });
    
    document.addEventListener('mouseup', () => {
        if (isDraggingWorkstation && draggedWorkstation) {
            // 更新工位数据
            const workstationId = draggedWorkstation.dataset.id;
            const workstation = workstations.find(ws => ws.id === workstationId);
            if (workstation) {
                workstation.x = parseFloat(draggedWorkstation.style.left);
                workstation.y = parseFloat(draggedWorkstation.style.top);
                workstation.updatedAt = new Date().toISOString();
                saveWorkstations();
                renderWorkstationTable();
            }
            isDraggingWorkstation = false;
            draggedWorkstation = null;
        }
        
        isDragging = false;
        elements.mapWrapper.style.cursor = isEditMode ? 'crosshair' : 'grab';
    });
    
    // 编辑模式下的点击添加工位
    elements.mapWrapper.addEventListener('click', (e) => {
        if (isEditMode && isAdmin && e.target === elements.floorPlan) {
            const floorPlanRect = elements.floorPlan.getBoundingClientRect();
            
            // 计算相对于背景图的准确位置，考虑偏移
            const x = e.clientX - floorPlanRect.left - mapOffset.x;
            const y = e.clientY - floorPlanRect.top - mapOffset.y;
            
            addWorkstationAtPosition(x, y);
        }
    });
}

// 缩放背景图（工位点保持固定大小）
function zoomWorkstationOverlay(factor) {
    currentZoom *= factor;
    currentZoom = Math.max(0.5, Math.min(3, currentZoom));
    // 取消背景图缩放，只进行平移
    updateWorkstationOverlayTransform();
}

// 重置地图视图
function resetMapView() {
    currentZoom = 1;
    mapOffset = { x: 0, y: 0 };
    // 重置背景图变换
    elements.floorPlan.style.transform = 'none';
    updateWorkstationOverlayTransform();
}

// 更新工位覆盖层变换（背景图保持固定）
function updateWorkstationOverlayTransform() {
    // 背景图保持固定大小，不进行缩放
    elements.floorPlan.style.transform = 'none';
    // 工位覆盖层只进行平移，不进行缩放
    elements.workstationOverlay.style.transform = `translate(${mapOffset.x}px, ${mapOffset.y}px)`;
}

// 切换编辑模式
function toggleEditMode() {
    if (!isAdmin) {
        showToast('需要管理员权限', 'error');
        return;
    }
    
    isEditMode = !isEditMode;
    elements.editMode.classList.toggle('active', isEditMode);
    elements.mapWrapper.style.cursor = isEditMode ? 'crosshair' : 'grab';
    
    showToast(isEditMode ? '已进入编辑模式，点击地图添加工位' : '已退出编辑模式', 'info');
}

// 在指定位置添加工位
function addWorkstationAtPosition(x, y) {
    // 确保位置在合理范围内，考虑新的工位大小（14px）
    const maxX = elements.floorPlan.offsetWidth;
    const maxY = elements.floorPlan.offsetHeight;
    
    const clampedX = Math.max(7, Math.min(x, maxX - 7));
    const clampedY = Math.max(7, Math.min(y, maxY - 7));
    
    const newId = generateWorkstationId();
    const newWorkstation = {
        id: newId,
        status: '空闲',
        user: '',
        dept: '',
        x: clampedX,
        y: clampedY,
        updatedAt: new Date().toISOString()
    };
    
    workstations.push(newWorkstation);
    saveWorkstations();
    renderWorkstations();
    showToast(`已添加工位 ${newId}`, 'success');
}

// 生成工位编号（仅数字，不带字母）
function generateWorkstationId() {
    const existingIds = workstations.map(ws => ws.id);
    let id = '1';
    let counter = 1;
    while (existingIds.includes(id)) {
        counter++;
        id = String(counter);
    }
    return id;
}

// 删除工位
function deleteWorkstation(id) {
    workstations = workstations.filter(ws => ws.id !== id);
    saveWorkstations();
    renderWorkstations();
    renderWorkstationTable();
    showToast(`已删除工位 ${id}`, 'success');
}

// 搜索工位
function performSearch() {
    const query = elements.searchInput.value.trim().toLowerCase();
    if (!query) {
        clearHighlights();
        return;
    }
    
    const matchingWorkstations = workstations.filter(ws => 
        ws.id.toLowerCase() === query || // 工位编号精确匹配
        ws.user.toLowerCase().includes(query) ||
        ws.dept.toLowerCase().includes(query)
    );
    
    highlightWorkstations(matchingWorkstations);
    
    if (matchingWorkstations.length > 0) {
        showToast(`找到 ${matchingWorkstations.length} 个匹配的工位，已高亮显示`, 'success');
        setTimeout(() => {
            const firstMatch = document.querySelector('.workstation.highlight');
            if (firstMatch) {
                firstMatch.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 500);
        // 3秒后自动移除高亮
        setTimeout(() => {
            clearHighlights();
        }, 3000);
    } else {
        showToast('未找到匹配的工位', 'info');
    }
}

// 筛选工位
function filterWorkstations() {
    const statusFilter = elements.statusFilter.value;
    const deptFilter = elements.deptFilter.value;
    
    let filteredWorkstations = workstations;
    
    if (statusFilter) {
        filteredWorkstations = filteredWorkstations.filter(ws => ws.status === statusFilter);
    }
    
    if (deptFilter) {
        filteredWorkstations = filteredWorkstations.filter(ws => ws.dept === deptFilter);
    }
    
    highlightWorkstations(filteredWorkstations);
}

// 高亮工位
function highlightWorkstations(workstations) {
    // 清除之前的高亮
    clearHighlights();
    
    // 添加新的高亮
    workstations.forEach(ws => {
        const element = document.querySelector(`[data-id="${ws.id}"]`);
        if (element) {
            element.classList.add('highlight');
            // 添加额外的视觉效果
            element.style.zIndex = '100';
            element.style.animation = 'searchBlink 0.8s infinite';
        }
    });
    
    // 如果只有一个匹配结果，添加特殊效果
    if (workstations.length === 1) {
        const element = document.querySelector(`[data-id="${workstations[0].id}"]`);
        if (element) {
            element.style.animation = 'searchBlink 0.6s infinite';
            element.style.boxShadow = '0 0 30px rgba(255, 255, 255, 1)';
        }
    }
}

// 清除高亮
function clearHighlights() {
    document.querySelectorAll('.workstation.highlight').forEach(el => {
        el.classList.remove('highlight');
        // 清除额外的样式
        el.style.zIndex = '';
        el.style.animation = '';
        el.style.boxShadow = '';
    });
}

// 渲染工位表格
function renderWorkstationTable() {
    elements.workstationTableBody.innerHTML = '';
    
    workstations.forEach(ws => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${ws.id}</td>
            <td><span class="status-badge status-${ws.status === '空闲' ? 'free' : ws.status === '占用' ? 'occupied' : 'maintenance'}">${ws.status}</span></td>
            <td>${ws.user || '-'}</td>
            <td>${ws.dept || '-'}</td>
            <td>${formatDate(ws.updatedAt)}</td>
            <td class="table-actions">
                <button class="btn-edit" onclick="editWorkstation('${ws.id}')">编辑</button>
                <button class="btn-delete" onclick="deleteWorkstationFromTable('${ws.id}')">删除</button>
            </td>
        `;
        elements.workstationTableBody.appendChild(row);
    });
}

// 编辑工位
function editWorkstation(id) {
    const workstation = workstations.find(ws => ws.id === id);
    if (workstation) {
        showWorkstationModal(workstation);
    }
}

// 从表格删除工位
function deleteWorkstationFromTable(id) {
    if (confirm(`确定要删除工位 ${id} 吗？`)) {
        deleteWorkstation(id);
    }
}

// 显示工位模态框
function showWorkstationModal(workstation = null) {
    selectedWorkstation = workstation;
    
    if (workstation) {
        // 编辑模式
        elements.modalTitle.textContent = '编辑工位';
        elements.wsId.value = workstation.id;
        elements.wsStatus.value = workstation.status;
        elements.wsUser.value = workstation.user;
        elements.wsDept.value = workstation.dept;
        elements.wsId.disabled = true; // 工位编号不可编辑
    } else {
        // 添加模式
        elements.modalTitle.textContent = '添加工位';
        elements.wsId.value = '';
        elements.wsStatus.value = '空闲';
        elements.wsUser.value = '';
        elements.wsDept.value = '';
        elements.wsId.disabled = false;
    }
    
    elements.workstationModal.classList.add('show');
}

// 关闭模态框
function closeModal() {
    elements.workstationModal.classList.remove('show');
    selectedWorkstation = null;
}

// 保存工位
function saveWorkstation() {
    const formData = {
        id: elements.wsId.value.trim(),
        status: elements.wsStatus.value,
        user: elements.wsUser.value.trim(),
        dept: elements.wsDept.value,
        updatedAt: new Date().toISOString()
    };
    
    // 验证必填字段
    if (!formData.id) {
        showToast('请输入工位编号', 'error');
        return;
    }
    
    if (selectedWorkstation) {
        // 更新现有工位
        const index = workstations.findIndex(ws => ws.id === selectedWorkstation.id);
        if (index !== -1) {
            workstations[index] = { ...selectedWorkstation, ...formData };
            showToast('工位信息已更新', 'success');
        }
    } else {
        // 添加新工位
        if (workstations.some(ws => ws.id === formData.id)) {
            showToast('工位编号已存在', 'error');
            return;
        }
        
        // 生成随机位置
        const x = Math.random() * 300 + 50;
        const y = Math.random() * 300 + 50;
        
        workstations.push({
            ...formData,
            x: x,
            y: y
        });
        showToast('工位添加成功', 'success');
    }
    
    saveWorkstations();
    renderWorkstations();
    renderWorkstationTable();
    closeModal();
}

// 显示添加工位模态框
function showAddWorkstationModal() {
    showWorkstationModal();
}

// 导入工位数据
function importWorkstationData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,.csv';
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    if (Array.isArray(data)) {
                        workstations = data;
                        saveWorkstations();
                        renderWorkstations();
                        renderWorkstationTable();
                        showToast('数据导入成功', 'success');
                    } else {
                        showToast('文件格式错误', 'error');
                    }
                } catch (error) {
                    showToast('文件解析失败', 'error');
                }
            };
            reader.readAsText(file);
        }
    };
    input.click();
}

// 导出工位数据
function exportWorkstationData() {
    const dataStr = JSON.stringify(workstations, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `workstations_${formatDate(new Date())}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('数据导出成功', 'success');
}

// 保存工位数据到JSON文件
function saveWorkstationData() {
    if (!isAdmin) {
        showToast('需要管理员权限', 'error');
        return;
    }
    
    const dataStr = JSON.stringify(workstations, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `workstations_data.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('工位数据已保存到JSON文件', 'success');
}

// 显示批量更新模态框
function showBatchUpdateModal() {
    if (!isAdmin) {
        showToast('需要管理员权限', 'error');
        return;
    }
    
    // 重置筛选条件
    elements.batchStatusFilter.value = '';
    elements.batchDeptFilter.value = '';
    elements.batchUserFilter.value = '';
    elements.batchIdStart.value = '';
    elements.batchIdEnd.value = '';
    elements.batchUpdateStatus.value = '';
    elements.batchUpdateDept.value = '';
    elements.batchUpdateUser.checked = false;
    elements.batchUpdateDeptClear.checked = false;
    
    // 显示模态框
    elements.batchUpdateModal.classList.add('show');
    
    // 初始化筛选结果
    updateFilteredWorkstations(workstations);
}

// 关闭批量更新模态框
function closeBatchModal() {
    elements.batchUpdateModal.classList.remove('show');
}

// 应用批量筛选
function applyBatchFilter() {
    const statusFilter = elements.batchStatusFilter.value;
    const deptFilter = elements.batchDeptFilter.value;
    const userFilter = elements.batchUserFilter.value.trim();
    const idStart = elements.batchIdStart.value.trim();
    const idEnd = elements.batchIdEnd.value.trim();
    
    let filtered = workstations;
    
    // 状态筛选
    if (statusFilter) {
        filtered = filtered.filter(ws => ws.status === statusFilter);
    }
    
    // 部门筛选
    if (deptFilter) {
        filtered = filtered.filter(ws => ws.dept === deptFilter);
    }
    
    // 使用人员筛选
    if (userFilter) {
        const userNames = userFilter.split(',').map(name => name.trim()).filter(name => name);
        if (userNames.length > 0) {
            filtered = filtered.filter(ws => {
                if (!ws.user) return false;
                return userNames.some(name => ws.user.includes(name));
            });
        }
    }
    
    // 工位编号范围筛选
    if (idStart || idEnd) {
        filtered = filtered.filter(ws => {
            const wsId = parseInt(ws.id);
            const start = idStart ? parseInt(idStart) : 0;
            const end = idEnd ? parseInt(idEnd) : Infinity;
            return wsId >= start && wsId <= end;
        });
    }
    
    updateFilteredWorkstations(filtered);
    showToast(`筛选到 ${filtered.length} 个工位`, 'info');
}

// 更新筛选结果显示
function updateFilteredWorkstations(filteredWorkstations) {
    elements.filteredCount.textContent = filteredWorkstations.length;
    
    if (filteredWorkstations.length === 0) {
        elements.filteredWorkstations.innerHTML = '<div style="text-align: center; color: #666; padding: 20px;">暂无符合条件的工位</div>';
        return;
    }
    
    const html = filteredWorkstations.map(ws => `
        <div class="filtered-workstation-item">
            <div class="ws-info">
                <span class="ws-id">${ws.id}</span>
                <span class="ws-status ${getStatusClass(ws.status)}">${ws.status}</span>
                <span class="ws-user">${ws.user || '未分配'}</span>
                <span class="ws-dept">${ws.dept || '未分配'}</span>
            </div>
        </div>
    `).join('');
    
    elements.filteredWorkstations.innerHTML = html;
}

// 获取状态样式类
function getStatusClass(status) {
    switch (status) {
        case '空闲': return 'free';
        case '占用': return 'occupied';
        case '维护中': return 'maintenance';
        default: return '';
    }
}

// 确认批量更新
function confirmBatchUpdate() {
    const filteredCount = parseInt(elements.filteredCount.textContent);
    if (filteredCount === 0) {
        showToast('没有可更新的工位', 'error');
        return;
    }
    
    const updateStatus = elements.batchUpdateStatus.value;
    const updateDept = elements.batchUpdateDept.value;
    const clearUser = elements.batchUpdateUser.checked;
    const clearDept = elements.batchUpdateDeptClear.checked;
    
    // 检查是否有更新内容
    if (!updateStatus && !updateDept && !clearUser && !clearDept) {
        showToast('请至少选择一项更新内容', 'error');
        return;
    }
    
    // 确认操作
    const confirmMessage = `确定要批量更新 ${filteredCount} 个工位吗？\n\n更新内容：\n` +
        (updateStatus ? `• 状态：${updateStatus}\n` : '') +
        (updateDept ? `• 部门：${updateDept}\n` : '') +
        (clearUser ? '• 清空使用人员\n' : '') +
        (clearDept ? '• 清空所有部门\n' : '');
    
    if (!confirm(confirmMessage)) {
        return;
    }
    
    // 执行批量更新
    const statusFilter = elements.batchStatusFilter.value;
    const deptFilter = elements.batchDeptFilter.value;
    const userFilter = elements.batchUserFilter.value.trim();
    const idStart = elements.batchIdStart.value.trim();
    const idEnd = elements.batchIdEnd.value.trim();
    
    let workstationsToUpdate = workstations;
    
    // 应用相同的筛选条件
    if (statusFilter) {
        workstationsToUpdate = workstationsToUpdate.filter(ws => ws.status === statusFilter);
    }
    if (deptFilter) {
        workstationsToUpdate = workstationsToUpdate.filter(ws => ws.dept === deptFilter);
    }
    if (userFilter) {
        const userNames = userFilter.split(',').map(name => name.trim()).filter(name => name);
        if (userNames.length > 0) {
            workstationsToUpdate = workstationsToUpdate.filter(ws => {
                if (!ws.user) return false;
                return userNames.some(name => ws.user.includes(name));
            });
        }
    }
    if (idStart || idEnd) {
        workstationsToUpdate = workstationsToUpdate.filter(ws => {
            const wsId = parseInt(ws.id);
            const start = idStart ? parseInt(idStart) : 0;
            const end = idEnd ? parseInt(idEnd) : Infinity;
            return wsId >= start && wsId <= end;
        });
    }
    
    // 执行更新
    let updatedCount = 0;
    workstationsToUpdate.forEach(ws => {
        let updated = false;
        
        if (updateStatus) {
            ws.status = updateStatus;
            updated = true;
        }
        
        if (updateDept) {
            ws.dept = updateDept;
            updated = true;
        }
        
        if (clearUser) {
            ws.user = '';
            updated = true;
        }
        
        if (clearDept) {
            ws.dept = '';
            updated = true;
        }
        
        if (updated) {
            ws.updateTime = new Date().toISOString();
            updatedCount++;
        }
    });
    
    // 保存并刷新显示
    saveWorkstations();
    renderWorkstations();
    renderWorkstationTable();
    
    // 关闭模态框并显示结果
    closeBatchModal();
    showToast(`批量更新完成，共更新 ${updatedCount} 个工位`, 'success');
    
    // 记录操作日志
    const logEntry = {
        action: '批量更新',
        timestamp: new Date().toISOString(),
        updatedCount: updatedCount,
        filters: {
            status: statusFilter || '全部',
            dept: deptFilter || '全部',
            user: userFilter || '全部',
            idRange: idStart && idEnd ? `${idStart}-${idEnd}` : '全部'
        },
        updates: {
            status: updateStatus || '无',
            dept: updateDept || '无',
            clearUser: clearUser,
            clearDept: clearDept
        }
    };
    
    // 这里可以保存操作日志到localStorage
    const logs = JSON.parse(localStorage.getItem('operationLogs') || '[]');
    logs.push(logEntry);
    localStorage.setItem('operationLogs', JSON.stringify(logs));
}

// 显示提示信息
function showToast(message, type = 'info') {
    elements.toast.textContent = message;
    elements.toast.className = `toast ${type}`;
    elements.toast.classList.add('show');
    
    setTimeout(() => {
        elements.toast.classList.remove('show');
    }, 3000);
}

// 显示加载状态
function showLoading() {
    elements.loading.classList.add('show');
}

// 隐藏加载状态
function hideLoading() {
    elements.loading.classList.remove('show');
}

// 格式化日期
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN');
}

// 显示欢迎信息
function showWelcomeMessage() {
    setTimeout(() => {
        showToast('欢迎使用智能工位管理看板系统！', 'info');
    }, 1000);
}

// 启动应用
document.addEventListener('DOMContentLoaded', init); 