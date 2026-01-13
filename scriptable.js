// ==================================================================
// Scriptable Directory Tree Viewer
// ==================================================================

const fm = FileManager.local();
let rootPaths = [];

// Parse input from Shortcuts or prompt user
async function parseInput() {
  const inputs = [];
  
  // Try various Scriptable input sources
  if (args.shortcutParameter) {
    const param = args.shortcutParameter;
    if (typeof param === 'string') {
      inputs.push(param);
    } else if (Array.isArray(param)) {
      inputs.push(...param);
    } else if (param.path) {
      inputs.push(param.path);
    }
  }
  
  if (args.plainTexts && args.plainTexts.length > 0) {
    inputs.push(...args.plainTexts);
  }
  
  if (args.fileURLs && args.fileURLs.length > 0) {
    inputs.push(...args.fileURLs.map(url => decodeURIComponent(url.replace('file://', ''))));
  }
  
  if (args.urls && args.urls.length > 0) {
    inputs.push(...args.urls.map(url => decodeURIComponent(url.replace('file://', ''))));
  }
  
  // If no inputs, prompt user
  if (inputs.length === 0) {
    try {
      const path = await DocumentPicker.openFolder();
      if (path) inputs.push(path);
    } catch (e) {
      // User cancelled or not supported
    }
  }
  
  // If still no input, use Documents directory as fallback
  if (inputs.length === 0) {
    inputs.push(fm.documentsDirectory());
  }
  
  return inputs;
}

// Get file extension
function getExtension(filename) {
  const parts = filename.split('.');
  if (parts.length > 1) {
    return parts[parts.length - 1].toLowerCase();
  }
  return '';
}

// Create node object from path and recursively load children
function buildTree(path, depth = 0, maxDepth = 10, isRoot = false) {
  const name = path.split('/').pop() || path;
  let isDir = false;
  let error = null;
  
  try {
    isDir = fm.isDirectory(path);
  } catch (e) {
    error = 'Access denied';
  }
  
  const node = {
    id: path,
    name: name,
    path: path,
    type: isDir ? 'folder' : 'file',
    depth: depth,
    children: [],
    error: error,
    isRoot: isRoot,
    extension: isDir ? '' : getExtension(name)
  };
  
  // Recursively load children for folders (with depth limit)
  if (isDir && !error && depth < maxDepth) {
    try {
      const contents = fm.listContents(path);
      
      const childNodes = [];
      for (const item of contents) {
        const fullPath = fm.joinPath(path, item);
        try {
          const childNode = buildTree(fullPath, depth + 1, maxDepth, false);
          childNodes.push(childNode);
        } catch (e) {
          childNodes.push({
            id: fullPath,
            name: item,
            path: fullPath,
            type: 'unknown',
            depth: depth + 1,
            children: [],
            error: 'Access denied',
            isRoot: false,
            extension: ''
          });
        }
      }
      
      // Sort: folders first, then files, alphabetically
      childNodes.sort((a, b) => {
        if (a.type === 'folder' && b.type !== 'folder') return -1;
        if (a.type !== 'folder' && b.type === 'folder') return 1;
        return a.name.localeCompare(b.name);
      });
      
      node.children = childNodes;
      
    } catch (e) {
      node.error = 'Cannot read directory';
    }
  }
  
  return node;
}

// Collect all file extensions in tree
function collectExtensions(nodes, extensions = new Set()) {
  for (const node of nodes) {
    if (node.type === 'file' && node.extension) {
      extensions.add(node.extension);
    }
    if (node.children && node.children.length > 0) {
      collectExtensions(node.children, extensions);
    }
  }
  return extensions;
}

// Build tree data
console.log('Loading directory structure...');
rootPaths = await parseInput();
const treeData = rootPaths.map(path => buildTree(path, 0, 8, true)); // Max depth of 8 to prevent performance issues

// Collect all extensions
const allExtensions = Array.from(collectExtensions(treeData)).sort();

// HTML template for WebView
const html = `
<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  background: #000;
  color: #fff;
  overflow: hidden;
  height: 100vh;
}

#header {
  position: sticky;
  top: 0;
  background: #1c1c1e;
  border-bottom: 1px solid #38383a;
  padding: 12px;
  z-index: 1000;
}

#title {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 10px;
}

#controls {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
  flex-wrap: wrap;
}

.btn {
  background: #2c2c2e;
  border: 1px solid #48484a;
  color: #fff;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  white-space: nowrap;
  -webkit-tap-highlight-color: transparent;
  transition: all 0.2s;
}

.btn:active {
  background: #3a3a3c;
}

.btn.active {
  background: #0a84ff;
  border-color: #0a84ff;
}

.dropdown {
  position: relative;
}

.dropdown-content {
  display: none;
  position: absolute;
  top: 100%;
  left: 0;
  background: #2c2c2e;
  border: 1px solid #48484a;
  border-radius: 8px;
  margin-top: 4px;
  max-height: 300px;
  overflow-y: auto;
  min-width: 200px;
  z-index: 1000;
  box-shadow: 0 4px 12px rgba(0,0,0,0.5);
}

.dropdown.open .dropdown-content {
  display: block;
}

.ext-option {
  padding: 10px 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.ext-option:active {
  background: #3a3a3c;
}

.ext-checkbox {
  width: 18px;
  height: 18px;
  border: 2px solid #48484a;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.ext-checkbox.checked {
  background: #0a84ff;
  border-color: #0a84ff;
}

.ext-checkbox.checked::after {
  content: '✓';
  color: white;
  font-size: 12px;
  font-weight: bold;
}

#search {
  width: 100%;
  background: #2c2c2e;
  border: 1px solid #48484a;
  color: #fff;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 14px;
}

#tree-container {
  height: calc(100vh - 150px);
  overflow-y: auto;
  overflow-x: auto;
  padding: 12px;
  -webkit-overflow-scrolling: touch;
}

.tree-item {
  margin-left: 0;
}

.tree-node {
  display: flex;
  align-items: center;
  padding: 10px 4px;
  cursor: pointer;
  user-select: none;
  min-height: 44px;
  -webkit-tap-highlight-color: transparent;
  border-radius: 6px;
  transition: background 0.15s;
}

.tree-node:active {
  background: #2c2c2e;
}

.tree-connector {
  display: inline-block;
  width: 20px;
  height: 100%;
  position: relative;
  flex-shrink: 0;
}

.tree-icon {
  margin-right: 8px;
  font-size: 18px;
  min-width: 24px;
  flex-shrink: 0;
}

.tree-name {
  font-size: 15px;
  word-break: break-word;
  line-height: 1.4;
}

.tree-name.root-folder {
  color: #ff69b4;
  font-weight: 700;
}

.tree-name.folder {
  color: #bb86fc;
  font-weight: 500;
}

.tree-name.file {
  color: #ffaa00;
}

.tree-error {
  color: #ff453a;
  font-size: 12px;
  margin-left: 8px;
  flex-shrink: 0;
}

.tree-children {
  margin-left: 24px;
  border-left: 1px solid #38383a;
  padding-left: 4px;
}

.hidden {
  display: none !important;
}

.collapsed > .tree-children {
  display: none;
}

</style>
</head>
<body>

<div id="header">
  <div id="title">Directory Tree</div>
  <div id="controls">
    <button class="btn" onclick="collapseAll()">Collapse All</button>
    <button class="btn" onclick="expandAll()">Expand All</button>
    <button class="btn" id="dotfiles-btn" onclick="toggleDotfiles()">Hide Dotfiles</button>
    <div class="dropdown" id="ext-dropdown">
      <button class="btn" onclick="toggleExtDropdown()">Filter Extensions ▾</button>
      <div class="dropdown-content" id="ext-list"></div>
    </div>
  </div>
  <input type="text" id="search" placeholder="Search..." oninput="filterTree()">
</div>

<div id="tree-container"></div>

<script>
let treeData = ${JSON.stringify(treeData)};
let allExtensions = ${JSON.stringify(allExtensions)};
let showDotfiles = true;
let filterText = '';
let selectedExtensions = new Set(allExtensions);
let expandedPaths = new Set();

function initExtensionFilter() {
  const extList = document.getElementById('ext-list');
  
  const selectAll = document.createElement('div');
  selectAll.className = 'ext-option';
  selectAll.innerHTML = '<div class="ext-checkbox checked"></div><span><strong>Select All</strong></span>';
  selectAll.onclick = (e) => {
    e.stopPropagation();
    const allChecked = selectedExtensions.size === allExtensions.length;
    if (allChecked) {
      selectedExtensions.clear();
    } else {
      selectedExtensions = new Set(allExtensions);
    }
    updateExtensionUI();
    renderTreePreserveState();
  };
  extList.appendChild(selectAll);
  
  const divider = document.createElement('div');
  divider.style.borderTop = '1px solid #48484a';
  divider.style.margin = '4px 0';
  extList.appendChild(divider);
  
  for (const ext of allExtensions) {
    const option = document.createElement('div');
    option.className = 'ext-option';
    option.dataset.ext = ext;
    option.innerHTML = '<div class="ext-checkbox checked"></div><span>.' + ext + '</span>';
    option.onclick = (e) => {
      e.stopPropagation();
      if (selectedExtensions.has(ext)) {
        selectedExtensions.delete(ext);
      } else {
        selectedExtensions.add(ext);
      }
      updateExtensionUI();
      renderTreePreserveState();
    };
    extList.appendChild(option);
  }
}

function updateExtensionUI() {
  const options = document.querySelectorAll('.ext-option');
  options.forEach(option => {
    const ext = option.dataset.ext;
    const checkbox = option.querySelector('.ext-checkbox');
    if (ext) {
      if (selectedExtensions.has(ext)) {
        checkbox.classList.add('checked');
      } else {
        checkbox.classList.remove('checked');
      }
    } else {
      // Select All checkbox
      if (selectedExtensions.size === allExtensions.length) {
        checkbox.classList.add('checked');
      } else {
        checkbox.classList.remove('checked');
      }
    }
  });
}

function toggleExtDropdown() {
  const dropdown = document.getElementById('ext-dropdown');
  dropdown.classList.toggle('open');
}

// Close dropdown when clicking outside
document.addEventListener('click', (e) => {
  const dropdown = document.getElementById('ext-dropdown');
  if (!dropdown.contains(e.target)) {
    dropdown.classList.remove('open');
  }
});

function captureExpandedState() {
  expandedPaths.clear();
  const items = document.querySelectorAll('.tree-item.expanded');
  items.forEach(item => {
    const path = item.dataset.path;
    if (path) {
      expandedPaths.add(path);
    }
  });
}

function getIcon(node, isExpanded) {
  if (node.type === 'folder') {
    return isExpanded ? '📂' : '📁';
  }
  
  // File type specific icons
  const ext = node.extension;
  if (['js', 'jsx', 'ts', 'tsx'].includes(ext)) return '📜';
  if (['json', 'xml', 'yaml', 'yml'].includes(ext)) return '📋';
  if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'].includes(ext)) return '🖼️';
  if (['mp4', 'mov', 'avi', 'mkv'].includes(ext)) return '🎬';
  if (['mp3', 'wav', 'flac', 'm4a'].includes(ext)) return '🎵';
  if (['pdf'].includes(ext)) return '📕';
  if (['zip', 'tar', 'gz', 'rar', '7z'].includes(ext)) return '📦';
  if (['md', 'txt'].includes(ext)) return '📝';
  if (['html', 'css'].includes(ext)) return '🌐';
  if (['py'].includes(ext)) return '🐍';
  if (['go'].includes(ext)) return '🔵';
  if (['db', 'sqlite', 'sql'].includes(ext)) return '🗄️';
  
  return '📄';
}

function shouldShowNode(node) {
  if (!showDotfiles && node.name.startsWith('.')) {
    return false;
  }
  
  if (node.type === 'file' && node.extension && !selectedExtensions.has(node.extension)) {
    return false;
  }
  
  if (filterText) {
    const searchLower = filterText.toLowerCase();
    return nodeMatchesSearch(node, searchLower);
  }
  return true;
}

function nodeMatchesSearch(node, searchLower) {
  if (node.name.toLowerCase().includes(searchLower)) {
    return true;
  }
  if (node.children) {
    for (const child of node.children) {
      if (nodeMatchesSearch(child, searchLower)) {
        return true;
      }
    }
  }
  return false;
}

function renderNode(node, container) {
  if (!shouldShowNode(node)) return null;
  
  const wrapper = document.createElement('div');
  const wasExpanded = expandedPaths.has(node.path);
  wrapper.className = 'tree-item ' + (wasExpanded ? 'expanded' : 'collapsed');
  wrapper.dataset.path = node.path;
  
  const nodeDiv = document.createElement('div');
  nodeDiv.className = 'tree-node';
  nodeDiv.style.paddingLeft = (node.depth * 20) + 'px';
  
  const icon = document.createElement('span');
  icon.className = 'tree-icon';
  icon.textContent = getIcon(node, wasExpanded);
  
  const name = document.createElement('span');
  name.className = 'tree-name';
  if (node.isRoot) {
    name.classList.add('root-folder');
  } else if (node.type === 'folder') {
    name.classList.add('folder');
  } else if (node.type === 'file') {
    name.classList.add('file');
  }
  name.textContent = node.name;
  
  nodeDiv.appendChild(icon);
  nodeDiv.appendChild(name);
  
  if (node.error) {
    const error = document.createElement('span');
    error.className = 'tree-error';
    error.textContent = '(' + node.error + ')';
    nodeDiv.appendChild(error);
  }
  
  wrapper.appendChild(nodeDiv);
  
  // Add children container
  if (node.type === 'folder' && node.children && node.children.length > 0) {
    const childrenContainer = document.createElement('div');
    childrenContainer.className = 'tree-children';
    
    for (const child of node.children) {
      renderNode(child, childrenContainer);
    }
    
    wrapper.appendChild(childrenContainer);
    
    nodeDiv.onclick = (e) => {
      e.stopPropagation();
      toggleNode(wrapper, icon, node);
    };
  }
  
  container.appendChild(wrapper);
  return wrapper;
}

function toggleNode(wrapper, icon, node) {
  const isCollapsed = wrapper.classList.contains('collapsed');
  
  if (isCollapsed) {
    wrapper.classList.remove('collapsed');
    wrapper.classList.add('expanded');
    icon.textContent = getIcon(node, true);
    expandedPaths.add(node.path);
  } else {
    wrapper.classList.add('collapsed');
    wrapper.classList.remove('expanded');
    icon.textContent = getIcon(node, false);
    expandedPaths.delete(node.path);
  }
}

function renderTree() {
  const container = document.getElementById('tree-container');
  container.innerHTML = '';
  
  for (const node of treeData) {
    renderNode(node, container);
  }
}

function renderTreePreserveState() {
  captureExpandedState();
  renderTree();
}

function collapseAll() {
  expandedPaths.clear();
  const items = document.querySelectorAll('.tree-item');
  items.forEach(item => {
    item.classList.add('collapsed');
    item.classList.remove('expanded');
    const icon = item.querySelector('.tree-icon');
    if (icon) {
      icon.textContent = '📁';
    }
  });
}

function expandAll() {
  const items = document.querySelectorAll('.tree-item');
  items.forEach(item => {
    if (item.querySelector('.tree-children')) {
      item.classList.remove('collapsed');
      item.classList.add('expanded');
      expandedPaths.add(item.dataset.path);
      const icon = item.querySelector('.tree-icon');
      if (icon) {
        icon.textContent = '📂';
      }
    }
  });
}

function toggleDotfiles() {
  showDotfiles = !showDotfiles;
  const btn = document.getElementById('dotfiles-btn');
  if (showDotfiles) {
    btn.textContent = 'Hide Dotfiles';
    btn.classList.remove('active');
  } else {
    btn.textContent = 'Show Dotfiles';
    btn.classList.add('active');
  }
  renderTreePreserveState();
}

function filterTree() {
  filterText = document.getElementById('search').value;
  renderTreePreserveState();
}

initExtensionFilter();
renderTree();
</script>

</body>
</html>
`;

// Create and present WebView
const wv = new WebView();
await wv.loadHTML(html);
await wv.present(true);
