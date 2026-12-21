import { initializeEditorRuntime } from "./core.js";
import { PdfEngine } from "./pdf-operations.js";

const TOOL_CONFIG = Object.freeze({
  Image: {
    rememberChanges: false,
    defaults: { width: 100, keepRatio: true, angle: 0, flipH: false, flipV: false }
  },
  Text: {
    rememberChanges: true,
    defaults: { font: "Arial", size: 18, color: "#212529", background: "#ffffff", backgroundOpacity: 0 }
  },
  Highlight: {
    rememberChanges: true,
    defaults: { height: 2.5, color: "#fff200", opacity: 25 }
  },
  Line: {
    rememberChanges: true,
    defaults: { stroke: "#0d6efd", strokeWidth: 2, opacity: 100 }
  },
  Rectangle: {
    rememberChanges: true,
    defaults: { stroke: "#0d6efd", strokeWidth: 2, opacity: 100, fill: "#ffffff", fillOpacity: 0, square: false }
  },
  Ellipse: {
    rememberChanges: true,
    defaults: { stroke: "#0d6efd", strokeWidth: 2, opacity: 100, fill: "#ffffff", fillOpacity: 0, circle: false }
  }
});

class EventBus {
  constructor() {
    this.target = new EventTarget();
  }
  on(name, handler) {
    this.target.addEventListener(name, handler);
    return () => this.target.removeEventListener(name, handler);
  }
  emit(name, detail = {}) {
    this.target.dispatchEvent(new CustomEvent(name, { detail }));
  }
}

class ToolSettingsManager {
  constructor() {
    this.settings = Object.fromEntries(
      Object.entries(TOOL_CONFIG).map(([name, item]) => [name, structuredClone(item.defaults)])
    );
  }
  get(name) {
    return structuredClone(this.settings[name]);
  }
  update(name, changes) {
    if (TOOL_CONFIG[name]?.rememberChanges) Object.assign(this.settings[name], changes);
  }
  reset(name) {
    this.settings[name] = structuredClone(TOOL_CONFIG[name].defaults);
  }
}

class PdfEditor {
  constructor() {
    this.events = new EventBus();
    this.state = {
      view: "list",
      pageId: null,
      activeTool: null,
      selectedObjectId: null,
      update(changes) { Object.assign(this, changes); }
    };
    this.toolSettings = new ToolSettingsManager();

    const toolNames = ["Text", "Image", "Highlight", "Line", "Rectangle", "Ellipse", "Draw"];
    const registeredTools = new Map(toolNames.map(name => [name, { name }]));

    this.toolManager = {
      tools: registeredTools,
      register(tool) {
        this.tools.set(tool.name, tool);
        return tool;
      },
      activate: name => {
        if (name !== null && !registeredTools.has(name)) {
          throw new Error("Unknown tool: " + name);
        }
        this.state.activeTool = name;
        this.events.emit("tool:changed", { tool: name });
        return registeredTools.get(name) || null;
      }
    };

    this.pageManager = {
      open: pageId => {
        this.state.update({ view: "details", pageId, activeTool: null, selectedObjectId: null });
        this.events.emit("view:changed", { view: "details", pageId });
      },
      back: () => {
        this.state.update({ view: "list", pageId: null, activeTool: null, selectedObjectId: null });
        this.events.emit("view:changed", { view: "list" });
      }
    };

    this.selectionManager = {
      selectObject: (id, type) => {
        this.state.selectedObjectId = id;
        this.events.emit("object:selected", { objectId: id, objectType: type });
      },
      clear: () => {
        this.state.selectedObjectId = null;
        this.events.emit("object:selected", { objectId: null });
      }
    };

    this.documentManager = {
      pages: [],
      setPages: pages => {
        this.documentManager.pages = pages;
        this.events.emit("document:changed", { pages });
      }
    };

    this.commandManager = {
      limit: 100,
      history: new Map(),
      execute: (scope, command) => {
        command.execute();
        const history = this.commandManager.history.get(scope) || [];
        history.push(command);
        if (history.length > this.commandManager.limit) history.shift();
        this.commandManager.history.set(scope, history);
        this.events.emit("history:changed", { scope, canUndo: true });
      },
      undo: scope => {
        const history = this.commandManager.history.get(scope) || [];
        const command = history.pop();
        if (command) {
          command.undo();
          this.events.emit("history:changed", { scope, canUndo: history.length > 0 });
        }
      }
    };
  }

  initialize() {
    initializeEditorRuntime(this, PdfEngine);
  }
}

const editor = new PdfEditor();
editor.initialize();
window.pdfEditor = editor;
