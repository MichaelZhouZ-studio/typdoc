var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// node_modules/react/cjs/react.production.min.js
var require_react_production_min = __commonJS({
  "node_modules/react/cjs/react.production.min.js"(exports2) {
    "use strict";
    var l = Symbol.for("react.element");
    var n = Symbol.for("react.portal");
    var p = Symbol.for("react.fragment");
    var q = Symbol.for("react.strict_mode");
    var r = Symbol.for("react.profiler");
    var t = Symbol.for("react.provider");
    var u = Symbol.for("react.context");
    var v = Symbol.for("react.forward_ref");
    var w = Symbol.for("react.suspense");
    var x = Symbol.for("react.memo");
    var y = Symbol.for("react.lazy");
    var z = Symbol.iterator;
    function A(a) {
      if (null === a || "object" !== typeof a) return null;
      a = z && a[z] || a["@@iterator"];
      return "function" === typeof a ? a : null;
    }
    var B = { isMounted: function() {
      return false;
    }, enqueueForceUpdate: function() {
    }, enqueueReplaceState: function() {
    }, enqueueSetState: function() {
    } };
    var C = Object.assign;
    var D = {};
    function E(a, b, e) {
      this.props = a;
      this.context = b;
      this.refs = D;
      this.updater = e || B;
    }
    E.prototype.isReactComponent = {};
    E.prototype.setState = function(a, b) {
      if ("object" !== typeof a && "function" !== typeof a && null != a) throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");
      this.updater.enqueueSetState(this, a, b, "setState");
    };
    E.prototype.forceUpdate = function(a) {
      this.updater.enqueueForceUpdate(this, a, "forceUpdate");
    };
    function F() {
    }
    F.prototype = E.prototype;
    function G(a, b, e) {
      this.props = a;
      this.context = b;
      this.refs = D;
      this.updater = e || B;
    }
    var H = G.prototype = new F();
    H.constructor = G;
    C(H, E.prototype);
    H.isPureReactComponent = true;
    var I = Array.isArray;
    var J = Object.prototype.hasOwnProperty;
    var K = { current: null };
    var L = { key: true, ref: true, __self: true, __source: true };
    function M(a, b, e) {
      var d, c = {}, k = null, h = null;
      if (null != b) for (d in void 0 !== b.ref && (h = b.ref), void 0 !== b.key && (k = "" + b.key), b) J.call(b, d) && !L.hasOwnProperty(d) && (c[d] = b[d]);
      var g = arguments.length - 2;
      if (1 === g) c.children = e;
      else if (1 < g) {
        for (var f = Array(g), m = 0; m < g; m++) f[m] = arguments[m + 2];
        c.children = f;
      }
      if (a && a.defaultProps) for (d in g = a.defaultProps, g) void 0 === c[d] && (c[d] = g[d]);
      return { $$typeof: l, type: a, key: k, ref: h, props: c, _owner: K.current };
    }
    function N(a, b) {
      return { $$typeof: l, type: a.type, key: b, ref: a.ref, props: a.props, _owner: a._owner };
    }
    function O(a) {
      return "object" === typeof a && null !== a && a.$$typeof === l;
    }
    function escape(a) {
      var b = { "=": "=0", ":": "=2" };
      return "$" + a.replace(/[=:]/g, function(a2) {
        return b[a2];
      });
    }
    var P = /\/+/g;
    function Q(a, b) {
      return "object" === typeof a && null !== a && null != a.key ? escape("" + a.key) : b.toString(36);
    }
    function R(a, b, e, d, c) {
      var k = typeof a;
      if ("undefined" === k || "boolean" === k) a = null;
      var h = false;
      if (null === a) h = true;
      else switch (k) {
        case "string":
        case "number":
          h = true;
          break;
        case "object":
          switch (a.$$typeof) {
            case l:
            case n:
              h = true;
          }
      }
      if (h) return h = a, c = c(h), a = "" === d ? "." + Q(h, 0) : d, I(c) ? (e = "", null != a && (e = a.replace(P, "$&/") + "/"), R(c, b, e, "", function(a2) {
        return a2;
      })) : null != c && (O(c) && (c = N(c, e + (!c.key || h && h.key === c.key ? "" : ("" + c.key).replace(P, "$&/") + "/") + a)), b.push(c)), 1;
      h = 0;
      d = "" === d ? "." : d + ":";
      if (I(a)) for (var g = 0; g < a.length; g++) {
        k = a[g];
        var f = d + Q(k, g);
        h += R(k, b, e, f, c);
      }
      else if (f = A(a), "function" === typeof f) for (a = f.call(a), g = 0; !(k = a.next()).done; ) k = k.value, f = d + Q(k, g++), h += R(k, b, e, f, c);
      else if ("object" === k) throw b = String(a), Error("Objects are not valid as a React child (found: " + ("[object Object]" === b ? "object with keys {" + Object.keys(a).join(", ") + "}" : b) + "). If you meant to render a collection of children, use an array instead.");
      return h;
    }
    function S(a, b, e) {
      if (null == a) return a;
      var d = [], c = 0;
      R(a, d, "", "", function(a2) {
        return b.call(e, a2, c++);
      });
      return d;
    }
    function T(a) {
      if (-1 === a._status) {
        var b = a._result;
        b = b();
        b.then(function(b2) {
          if (0 === a._status || -1 === a._status) a._status = 1, a._result = b2;
        }, function(b2) {
          if (0 === a._status || -1 === a._status) a._status = 2, a._result = b2;
        });
        -1 === a._status && (a._status = 0, a._result = b);
      }
      if (1 === a._status) return a._result.default;
      throw a._result;
    }
    var U = { current: null };
    var V = { transition: null };
    var W = { ReactCurrentDispatcher: U, ReactCurrentBatchConfig: V, ReactCurrentOwner: K };
    function X() {
      throw Error("act(...) is not supported in production builds of React.");
    }
    exports2.Children = { map: S, forEach: function(a, b, e) {
      S(a, function() {
        b.apply(this, arguments);
      }, e);
    }, count: function(a) {
      var b = 0;
      S(a, function() {
        b++;
      });
      return b;
    }, toArray: function(a) {
      return S(a, function(a2) {
        return a2;
      }) || [];
    }, only: function(a) {
      if (!O(a)) throw Error("React.Children.only expected to receive a single React element child.");
      return a;
    } };
    exports2.Component = E;
    exports2.Fragment = p;
    exports2.Profiler = r;
    exports2.PureComponent = G;
    exports2.StrictMode = q;
    exports2.Suspense = w;
    exports2.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = W;
    exports2.act = X;
    exports2.cloneElement = function(a, b, e) {
      if (null === a || void 0 === a) throw Error("React.cloneElement(...): The argument must be a React element, but you passed " + a + ".");
      var d = C({}, a.props), c = a.key, k = a.ref, h = a._owner;
      if (null != b) {
        void 0 !== b.ref && (k = b.ref, h = K.current);
        void 0 !== b.key && (c = "" + b.key);
        if (a.type && a.type.defaultProps) var g = a.type.defaultProps;
        for (f in b) J.call(b, f) && !L.hasOwnProperty(f) && (d[f] = void 0 === b[f] && void 0 !== g ? g[f] : b[f]);
      }
      var f = arguments.length - 2;
      if (1 === f) d.children = e;
      else if (1 < f) {
        g = Array(f);
        for (var m = 0; m < f; m++) g[m] = arguments[m + 2];
        d.children = g;
      }
      return { $$typeof: l, type: a.type, key: c, ref: k, props: d, _owner: h };
    };
    exports2.createContext = function(a) {
      a = { $$typeof: u, _currentValue: a, _currentValue2: a, _threadCount: 0, Provider: null, Consumer: null, _defaultValue: null, _globalName: null };
      a.Provider = { $$typeof: t, _context: a };
      return a.Consumer = a;
    };
    exports2.createElement = M;
    exports2.createFactory = function(a) {
      var b = M.bind(null, a);
      b.type = a;
      return b;
    };
    exports2.createRef = function() {
      return { current: null };
    };
    exports2.forwardRef = function(a) {
      return { $$typeof: v, render: a };
    };
    exports2.isValidElement = O;
    exports2.lazy = function(a) {
      return { $$typeof: y, _payload: { _status: -1, _result: a }, _init: T };
    };
    exports2.memo = function(a, b) {
      return { $$typeof: x, type: a, compare: void 0 === b ? null : b };
    };
    exports2.startTransition = function(a) {
      var b = V.transition;
      V.transition = {};
      try {
        a();
      } finally {
        V.transition = b;
      }
    };
    exports2.unstable_act = X;
    exports2.useCallback = function(a, b) {
      return U.current.useCallback(a, b);
    };
    exports2.useContext = function(a) {
      return U.current.useContext(a);
    };
    exports2.useDebugValue = function() {
    };
    exports2.useDeferredValue = function(a) {
      return U.current.useDeferredValue(a);
    };
    exports2.useEffect = function(a, b) {
      return U.current.useEffect(a, b);
    };
    exports2.useId = function() {
      return U.current.useId();
    };
    exports2.useImperativeHandle = function(a, b, e) {
      return U.current.useImperativeHandle(a, b, e);
    };
    exports2.useInsertionEffect = function(a, b) {
      return U.current.useInsertionEffect(a, b);
    };
    exports2.useLayoutEffect = function(a, b) {
      return U.current.useLayoutEffect(a, b);
    };
    exports2.useMemo = function(a, b) {
      return U.current.useMemo(a, b);
    };
    exports2.useReducer = function(a, b, e) {
      return U.current.useReducer(a, b, e);
    };
    exports2.useRef = function(a) {
      return U.current.useRef(a);
    };
    exports2.useState = function(a) {
      return U.current.useState(a);
    };
    exports2.useSyncExternalStore = function(a, b, e) {
      return U.current.useSyncExternalStore(a, b, e);
    };
    exports2.useTransition = function() {
      return U.current.useTransition();
    };
    exports2.version = "18.3.1";
  }
});

// node_modules/react/index.js
var require_react = __commonJS({
  "node_modules/react/index.js"(exports2, module2) {
    "use strict";
    if (true) {
      module2.exports = require_react_production_min();
    } else {
      module2.exports = null;
    }
  }
});

// node_modules/react/cjs/react-jsx-runtime.production.min.js
var require_react_jsx_runtime_production_min = __commonJS({
  "node_modules/react/cjs/react-jsx-runtime.production.min.js"(exports2) {
    "use strict";
    var f = require_react();
    var k = Symbol.for("react.element");
    var l = Symbol.for("react.fragment");
    var m = Object.prototype.hasOwnProperty;
    var n = f.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner;
    var p = { key: true, ref: true, __self: true, __source: true };
    function q(c, a, g) {
      var b, d = {}, e = null, h = null;
      void 0 !== g && (e = "" + g);
      void 0 !== a.key && (e = "" + a.key);
      void 0 !== a.ref && (h = a.ref);
      for (b in a) m.call(a, b) && !p.hasOwnProperty(b) && (d[b] = a[b]);
      if (c && c.defaultProps) for (b in a = c.defaultProps, a) void 0 === d[b] && (d[b] = a[b]);
      return { $$typeof: k, type: c, key: e, ref: h, props: d, _owner: n.current };
    }
    exports2.Fragment = l;
    exports2.jsx = q;
    exports2.jsxs = q;
  }
});

// node_modules/react/jsx-runtime.js
var require_jsx_runtime = __commonJS({
  "node_modules/react/jsx-runtime.js"(exports2, module2) {
    "use strict";
    if (true) {
      module2.exports = require_react_jsx_runtime_production_min();
    } else {
      module2.exports = null;
    }
  }
});

// <stdin>
var stdin_exports = {};
__export(stdin_exports, {
  DeleteCellsDialog: () => DeleteCellsDialog,
  InsertTableDialogEx: () => InsertTableDialogEx,
  InsertTableGrid: () => InsertTableGrid,
  SplitCellDialog: () => SplitCellDialog,
  TablePropertiesDialog: () => TablePropertiesDialog
});
module.exports = __toCommonJS(stdin_exports);

// src/components/TableDialogs.tsx
var import_react = __toESM(require_react(), 1);
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
var modalStyle = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.35)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 1e3
};
function FieldRow({ label, children, hint }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "w-field-row", style: { display: "flex", alignItems: "center", gap: 8, margin: "6px 0" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { style: { minWidth: 92, fontSize: 12 }, children: label }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 6, flex: 1 }, children: [
      children,
      hint && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontSize: 11, color: "var(--text-muted, #888)" }, children: hint })
    ] })
  ] });
}
function TriGrid({
  options,
  value,
  onChange,
  ariaBase
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { role: "radiogroup", style: { display: "flex", gap: 4 }, children: options.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "button",
    {
      type: "button",
      role: "radio",
      "aria-checked": value === o.key,
      "aria-label": `${ariaBase}\uFF1A${o.label}`,
      className: `w-tri-btn${value === o.key ? " active" : ""}`,
      onClick: () => onChange(o.key),
      children: o.label
    },
    o.key
  )) });
}
var TAB_KEYS = ["\u8868\u683C", "\u884C", "\u5217", "\u5355\u5143\u683C", "\u66FF\u4EE3\u6587\u5B57"];
function TablePropertiesDialog({
  initial,
  initialRow,
  initialCol,
  onApply,
  onClose
}) {
  const [tab, setTab] = (0, import_react.useState)("\u8868\u683C");
  const [draft, setDraft] = (0, import_react.useState)(JSON.parse(JSON.stringify(initial)));
  const [rowIdx, setRowIdx] = (0, import_react.useState)(Math.max(0, Math.min(initialRow, initial.rows.length - 1)));
  const [colIdx, setColIdx] = (0, import_react.useState)(Math.max(0, Math.min(initialCol, initial.colWidths.length - 1)));
  const [editedRows] = (0, import_react.useState)(/* @__PURE__ */ new Set());
  const [editedCols] = (0, import_react.useState)(/* @__PURE__ */ new Set());
  const [editedCells] = (0, import_react.useState)(/* @__PURE__ */ new Set());
  const row = draft.rows[Math.min(rowIdx, draft.rows.length - 1)];
  const cellRow = draft.cells[Math.min(rowIdx, draft.cells.length - 1)];
  const cell = cellRow?.[Math.min(colIdx, cellRow.length - 1)];
  const colWidth = draft.colWidths[Math.min(colIdx, draft.colWidths.length - 1)];
  const patchRow = (patch) => {
    setDraft((d) => {
      const rows = d.rows.map((r, i) => i === rowIdx ? { ...r, ...patch } : r);
      return { ...d, rows };
    });
    editedRows.add(rowIdx);
  };
  const patchCol = (w) => {
    setDraft((d) => {
      const colWidths = d.colWidths.map((v, i) => i === colIdx ? w : v);
      return { ...d, colWidths };
    });
    editedCols.add(colIdx);
  };
  const patchCell = (patch) => {
    setDraft((d) => {
      const cells = d.cells.map(
        (rowCells, r) => r === rowIdx ? rowCells.map((c, i) => i === colIdx ? { ...c, ...patch } : c) : rowCells
      );
      return { ...d, cells };
    });
    editedCells.add(`${rowIdx}:${colIdx}`);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: modalStyle, role: "dialog", "aria-modal": "true", "aria-label": "\u8868\u683C\u5C5E\u6027", onClick: onClose, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "div",
    {
      className: "w-dialog-panel",
      style: { background: "var(--surface, #fff)", borderRadius: 6, minWidth: 420, maxWidth: 480, padding: 0, boxShadow: "0 8px 32px rgba(0,0,0,0.25)" },
      onClick: (e) => e.stopPropagation(),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-dialog-tabs", role: "tablist", style: { display: "flex", borderBottom: "1px solid var(--border, #ccc)" }, children: TAB_KEYS.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "button",
          {
            type: "button",
            role: "tab",
            "aria-selected": tab === t,
            onClick: () => setTab(t),
            style: {
              padding: "8px 14px",
              border: "none",
              background: tab === t ? "var(--surface-alt, #eef)" : "transparent",
              borderBottom: tab === t ? "2px solid var(--accent, #2b579a)" : "2px solid transparent",
              cursor: "pointer",
              fontSize: 12
            },
            children: t
          },
          t
        )) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "12px 16px", minHeight: 220 }, children: [
          tab === "\u8868\u683C" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { label: "\u6307\u5B9A\u5BBD\u5EA6", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  type: "checkbox",
                  "aria-label": "\u6307\u5B9A\u5BBD\u5EA6",
                  checked: draft.tableWidthEnabled,
                  onChange: (e) => setDraft((d) => ({ ...d, tableWidthEnabled: e.target.checked }))
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  type: "number",
                  "aria-label": "\u8868\u683C\u5BBD\u5EA6\u503C",
                  style: { width: 90 },
                  disabled: !draft.tableWidthEnabled,
                  value: draft.tableWidth.value,
                  min: 0,
                  onChange: (e) => setDraft((d) => ({ ...d, tableWidth: { ...d.tableWidth, value: Number(e.target.value) } }))
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                "select",
                {
                  "aria-label": "\u8868\u683C\u5BBD\u5EA6\u5EA6\u91CF\u5355\u4F4D",
                  disabled: !draft.tableWidthEnabled,
                  value: draft.tableWidth.unit,
                  onChange: (e) => setDraft((d) => ({ ...d, tableWidth: { ...d.tableWidth, unit: e.target.value } })),
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "px", children: "\u50CF\u7D20" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "pt", children: "\u78C5" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "%", children: "\u767E\u5206\u6BD4" })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldRow, { label: "\u5BF9\u9F50\u65B9\u5F0F", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              TriGrid,
              {
                ariaBase: "\u8868\u683C\u5BF9\u9F50\u65B9\u5F0F",
                options: [
                  { key: "left", label: "\u5DE6\u5BF9\u9F50" },
                  { key: "center", label: "\u5C45\u4E2D" },
                  { key: "right", label: "\u53F3\u5BF9\u9F50" }
                ],
                value: draft.align,
                onChange: (k) => setDraft((d) => ({ ...d, align: k }))
              }
            ) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { label: "\u5DE6\u7F29\u8FDB", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  type: "number",
                  "aria-label": "\u5DE6\u7F29\u8FDB\uFF08\u78C5\uFF09",
                  style: { width: 90 },
                  disabled: draft.align !== "left",
                  value: draft.indentLeftPt,
                  min: 0,
                  onChange: (e) => setDraft((d) => ({ ...d, indentLeftPt: Math.max(0, Number(e.target.value)) }))
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontSize: 12 }, children: "\u78C5" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldRow, { label: "\u6587\u5B57\u73AF\u7ED5", hint: "Typst \u65E0\u539F\u751F\u5BF9\u5E94\u9879\uFF1A\u4EC5\u968F .typz \u4FDD\u5B58", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              TriGrid,
              {
                ariaBase: "\u6587\u5B57\u73AF\u7ED5",
                options: [
                  { key: "none", label: "\u65E0" },
                  { key: "wrap", label: "\u73AF\u7ED5" }
                ],
                value: draft.textWrap,
                onChange: (k) => setDraft((d) => ({ ...d, textWrap: k }))
              }
            ) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldRow, { label: "", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", disabled: true, title: "\u6682\u672A\u5B9E\u73B0\uFF1A\u8FB9\u6846\u548C\u5E95\u7EB9\uFF08\u7559 W3-2 \u8868\u683C\u6837\u5F0F\u6CE2\u6B21\uFF09", children: "\u8FB9\u6846\u548C\u5E95\u7EB9(B)\u2026" }) })
          ] }),
          tab === "\u884C" && row && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { fontSize: 12 }, children: [
                "\u7B2C ",
                rowIdx + 1,
                " \u884C / \u5171 ",
                draft.rows.length,
                " \u884C"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", "aria-label": "\u4E0A\u4E00\u884C", disabled: rowIdx === 0, onClick: () => setRowIdx((i) => Math.max(0, i - 1)), children: "\u4E0A\u4E00\u884C" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", "aria-label": "\u4E0B\u4E00\u884C", disabled: rowIdx >= draft.rows.length - 1, onClick: () => setRowIdx((i) => Math.min(draft.rows.length - 1, i + 1)), children: "\u4E0B\u4E00\u884C" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { label: "\u6307\u5B9A\u9AD8\u5EA6", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  type: "checkbox",
                  "aria-label": "\u6307\u5B9A\u9AD8\u5EA6",
                  checked: row.heightEnabled,
                  onChange: (e) => patchRow({ heightEnabled: e.target.checked })
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  type: "number",
                  "aria-label": "\u884C\u9AD8\u503C",
                  style: { width: 90 },
                  disabled: !row.heightEnabled,
                  value: row.heightPt,
                  min: 0,
                  onChange: (e) => patchRow({ heightPt: Math.max(0, Number(e.target.value)) })
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontSize: 12 }, children: "\u78C5" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                "select",
                {
                  "aria-label": "\u884C\u9AD8\u503C\u662F",
                  disabled: !row.heightEnabled,
                  value: row.heightRule,
                  onChange: (e) => patchRow({ heightRule: e.target.value }),
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "min", children: "\u6700\u5C0F\u503C" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "fixed", children: "\u56FA\u5B9A\u503C" })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldRow, { label: "", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { style: { fontSize: 12, display: "flex", gap: 6, alignItems: "center" }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  type: "checkbox",
                  "aria-label": "\u5141\u8BB8\u8DE8\u9875\u65AD\u884C",
                  checked: row.allowBreak,
                  onChange: (e) => patchRow({ allowBreak: e.target.checked })
                }
              ),
              "\u5141\u8BB8\u8DE8\u9875\u65AD\u884C\uFF08Typst \u65E0\u5BF9\u5E94\u9879\uFF0C\u4EC5\u968F .typz \u4FDD\u5B58\uFF09"
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldRow, { label: "", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { style: { fontSize: 12, display: "flex", gap: 6, alignItems: "center" }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  type: "checkbox",
                  "aria-label": "\u5728\u5404\u9875\u9876\u7AEF\u4EE5\u6807\u9898\u884C\u5F62\u5F0F\u91CD\u590D\u51FA\u73B0",
                  checked: row.headerRepeat,
                  onChange: (e) => patchRow({ headerRepeat: e.target.checked })
                }
              ),
              "\u5728\u5404\u9875\u9876\u7AEF\u4EE5\u6807\u9898\u884C\u5F62\u5F0F\u91CD\u590D\u51FA\u73B0\uFF08\u8868\u5934\u884C\uFF09"
            ] }) })
          ] }),
          tab === "\u5217" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { fontSize: 12 }, children: [
                "\u7B2C ",
                colIdx + 1,
                " \u5217 / \u5171 ",
                draft.colWidths.length,
                " \u5217"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", "aria-label": "\u524D\u4E00\u5217", disabled: colIdx === 0, onClick: () => setColIdx((i) => Math.max(0, i - 1)), children: "\u524D\u4E00\u5217" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", "aria-label": "\u540E\u4E00\u5217", disabled: colIdx >= draft.colWidths.length - 1, onClick: () => setColIdx((i) => Math.min(draft.colWidths.length - 1, i + 1)), children: "\u540E\u4E00\u5217" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { label: "\u6307\u5B9A\u5BBD\u5EA6", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  type: "checkbox",
                  "aria-label": "\u5217\u6307\u5B9A\u5BBD\u5EA6",
                  checked: colWidth != null,
                  onChange: (e) => patchCol(e.target.checked ? 96 : null)
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  type: "number",
                  "aria-label": "\u5217\u5BBD\u5EA6\u503C",
                  style: { width: 90 },
                  disabled: colWidth == null,
                  value: colWidth ?? 96,
                  min: 8,
                  onChange: (e) => patchCol(Math.max(8, Number(e.target.value)))
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontSize: 12 }, children: "\u50CF\u7D20" })
            ] })
          ] }),
          tab === "\u5355\u5143\u683C" && cell && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { fontSize: 12 }, children: [
              "\u7B2C ",
              rowIdx + 1,
              " \u884C \xB7 \u7B2C ",
              colIdx + 1,
              " \u5217"
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldRow, { label: "\u5782\u76F4\u5BF9\u9F50", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              TriGrid,
              {
                ariaBase: "\u5355\u5143\u683C\u5782\u76F4\u5BF9\u9F50",
                options: [
                  { key: "top", label: "\u9876\u7AEF" },
                  { key: "middle", label: "\u5C45\u4E2D" },
                  { key: "bottom", label: "\u5E95\u7AEF" }
                ],
                value: cell.verticalAlign ?? "top",
                onChange: (k) => patchCell({ verticalAlign: k === "top" ? null : k })
              }
            ) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldRow, { label: "\u6587\u5B57\u65B9\u5411", hint: "\u7F16\u8F91\u6001\u7AD6\u6392\u663E\u793A\uFF1BTypst \u65E0\u5BF9\u5E94\u9879\uFF0C\u4EC5\u968F .typz \u4FDD\u5B58", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              TriGrid,
              {
                ariaBase: "\u5355\u5143\u683C\u6587\u5B57\u65B9\u5411",
                options: [
                  { key: "ltr", label: "\u6C34\u5E73" },
                  { key: "ttb", label: "\u5782\u76F4" }
                ],
                value: cell.textDirection ?? "ltr",
                onChange: (k) => patchCell({ textDirection: k === "ltr" ? null : "ttb" })
              }
            ) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldRow, { label: "", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", disabled: true, title: "\u6682\u672A\u5B9E\u73B0\uFF1A\u5355\u5143\u683C\u9009\u9879\uFF08\u8FB9\u8DDD/\u95F4\u8DDD\uFF0C\u7559 W3-2\uFF09", children: "\u9009\u9879(O)\u2026" }) })
          ] }),
          tab === "\u66FF\u4EE3\u6587\u5B57" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldRow, { label: "\u6807\u9898", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                type: "text",
                "aria-label": "\u66FF\u4EE3\u6587\u5B57\u6807\u9898",
                style: { flex: 1 },
                value: draft.altTitle,
                onChange: (e) => setDraft((d) => ({ ...d, altTitle: e.target.value }))
              }
            ) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldRow, { label: "\u8BF4\u660E", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "textarea",
              {
                "aria-label": "\u66FF\u4EE3\u6587\u5B57\u8BF4\u660E",
                style: { flex: 1, minHeight: 60 },
                value: draft.altDescription,
                onChange: (e) => setDraft((d) => ({ ...d, altDescription: e.target.value }))
              }
            ) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { style: { fontSize: 11, color: "var(--text-muted, #888)" }, children: "\u66FF\u4EE3\u6587\u5B57\uFF08\u65E0\u969C\u788D\uFF09\u4EC5\u968F .typz \u7684 state.json \u4FDD\u5B58\uFF1BTypst \u65E0\u539F\u751F\u5BF9\u5E94\u9879\uFF0C\u5BFC\u51FA .typ \u65F6\u4E0D\u5199\u5165\u3002" })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "flex-end", gap: 8, padding: "10px 16px", borderTop: "1px solid var(--border, #ccc)" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: onClose, children: "\u53D6\u6D88" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              className: "w-primary-btn",
              onClick: () => onApply(draft, editedRows, editedCols, editedCells),
              children: "\u786E\u5B9A"
            }
          )
        ] })
      ]
    }
  ) });
}
function SplitCellDialog({
  onApply,
  onClose
}) {
  const [cols, setCols] = (0, import_react.useState)(2);
  const [rows, setRows] = (0, import_react.useState)(1);
  const [mergeFirst, setMergeFirst] = (0, import_react.useState)(false);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: modalStyle, role: "dialog", "aria-modal": "true", "aria-label": "\u62C6\u5206\u5355\u5143\u683C", onClick: onClose, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "div",
    {
      style: { background: "var(--surface, #fff)", borderRadius: 6, minWidth: 320, padding: 16, boxShadow: "0 8px 32px rgba(0,0,0,0.25)" },
      onClick: (e) => e.stopPropagation(),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { style: { margin: "0 0 12px", fontSize: 14 }, children: "\u62C6\u5206\u5355\u5143\u683C" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldRow, { label: "\u5217\u6570", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "number", "aria-label": "\u62C6\u5206\u5217\u6570", style: { width: 90 }, min: 1, max: 30, value: cols, onChange: (e) => setCols(Math.max(1, Math.min(30, Number(e.target.value)))) }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldRow, { label: "\u884C\u6570", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "number", "aria-label": "\u62C6\u5206\u884C\u6570", style: { width: 90 }, min: 1, max: 30, value: rows, onChange: (e) => setRows(Math.max(1, Math.min(30, Number(e.target.value)))) }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldRow, { label: "", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { style: { fontSize: 12, display: "flex", gap: 6, alignItems: "center" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", "aria-label": "\u62C6\u5206\u524D\u5408\u5E76\u5355\u5143\u683C", checked: mergeFirst, onChange: (e) => setMergeFirst(e.target.checked) }),
          "\u62C6\u5206\u524D\u5408\u5E76\u5355\u5143\u683C"
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: onClose, children: "\u53D6\u6D88" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "w-primary-btn", onClick: () => onApply(cols, rows, mergeFirst), children: "\u786E\u5B9A" })
        ] })
      ]
    }
  ) });
}
function DeleteCellsDialog({
  onApply,
  onClose
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: modalStyle, role: "dialog", "aria-modal": "true", "aria-label": "\u5220\u9664\u5355\u5143\u683C", onClick: onClose, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "div",
    {
      style: { background: "var(--surface, #fff)", borderRadius: 6, minWidth: 320, padding: 16, boxShadow: "0 8px 32px rgba(0,0,0,0.25)" },
      onClick: (e) => e.stopPropagation(),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { style: { margin: "0 0 12px", fontSize: 14 }, children: "\u5220\u9664\u5355\u5143\u683C" }),
        [
          ["left", "\u53F3\u4FA7\u5355\u5143\u683C\u5DE6\u79FB"],
          ["up", "\u4E0B\u65B9\u5355\u5143\u683C\u4E0A\u79FB"],
          ["row", "\u5220\u9664\u6574\u884C"],
          ["column", "\u5220\u9664\u6574\u5217"]
        ].map(([mode, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { style: { display: "flex", gap: 8, alignItems: "center", margin: "6px 0", fontSize: 12 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "radio", name: "del-cells-mode", "aria-label": label, defaultChecked: mode === "left", onChange: () => {
          } }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => {
            onApply(mode);
          }, children: label })
        ] }, mode)),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "flex", justifyContent: "flex-end", marginTop: 12 }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: onClose, children: "\u53D6\u6D88" }) })
      ]
    }
  ) });
}
function InsertTableDialogEx({
  defaultCols,
  defaultRows,
  rememberDefault,
  onInsert,
  onClose
}) {
  const [cols, setCols] = (0, import_react.useState)(Math.max(1, defaultCols));
  const [rows, setRows] = (0, import_react.useState)(Math.max(1, defaultRows));
  const [autofit, setAutofit] = (0, import_react.useState)("fixed-auto");
  const [fixedWidth, setFixedWidth] = (0, import_react.useState)(96);
  const [remember, setRemember] = (0, import_react.useState)(rememberDefault);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: modalStyle, role: "dialog", "aria-modal": "true", "aria-label": "\u63D2\u5165\u8868\u683C", onClick: onClose, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "div",
    {
      style: { background: "var(--surface, #fff)", borderRadius: 6, minWidth: 360, padding: 16, boxShadow: "0 8px 32px rgba(0,0,0,0.25)" },
      onClick: (e) => e.stopPropagation(),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { style: { margin: "0 0 12px", fontSize: 14 }, children: "\u63D2\u5165\u8868\u683C" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { label: "\u8868\u683C\u5C3A\u5BF8", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontSize: 12 }, children: "\u5217\u6570" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "number", "aria-label": "\u5217\u6570", style: { width: 70 }, min: 1, max: 30, value: cols, onChange: (e) => setCols(Math.max(1, Math.min(30, Number(e.target.value)))) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontSize: 12 }, children: "\u884C\u6570" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "number", "aria-label": "\u884C\u6570", style: { width: 70 }, min: 1, max: 50, value: rows, onChange: (e) => setRows(Math.max(1, Math.min(50, Number(e.target.value)))) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldRow, { label: "\u81EA\u52A8\u8C03\u6574\u64CD\u4F5C", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: 4, fontSize: 12 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { style: { display: "flex", gap: 6, alignItems: "center" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "radio", name: "insert-autofit", "aria-label": "\u56FA\u5B9A\u5217\u5BBD", checked: autofit === "fixed-auto" || autofit === "fixed-value", onChange: () => setAutofit("fixed-auto") }),
            "\u56FA\u5B9A\u5217\u5BBD\uFF1A",
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { "aria-label": "\u56FA\u5B9A\u5217\u5BBD\u65B9\u5F0F", value: autofit === "fixed-value" ? "value" : "auto", onChange: (e) => setAutofit(e.target.value === "value" ? "fixed-value" : "fixed-auto"), disabled: autofit !== "fixed-auto" && autofit !== "fixed-value", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "auto", children: "\u81EA\u52A8" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "value", children: "\u56FA\u5B9A\u5217\u5BBD\uFF08\u50CF\u7D20\uFF09" })
            ] }),
            autofit === "fixed-value" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "number", "aria-label": "\u521D\u59CB\u5217\u5BBD\u50CF\u7D20", style: { width: 80 }, min: 24, value: fixedWidth, onChange: (e) => setFixedWidth(Math.max(24, Number(e.target.value))) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { style: { display: "flex", gap: 6, alignItems: "center" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "radio", name: "insert-autofit", "aria-label": "\u6839\u636E\u5185\u5BB9\u8C03\u6574\u8868\u683C", checked: autofit === "content", onChange: () => setAutofit("content") }),
            "\u6839\u636E\u5185\u5BB9\u8C03\u6574\u8868\u683C"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { style: { display: "flex", gap: 6, alignItems: "center" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "radio", name: "insert-autofit", "aria-label": "\u6839\u636E\u7A97\u53E3\u8C03\u6574\u8868\u683C", checked: autofit === "window", onChange: () => setAutofit("window") }),
            "\u6839\u636E\u7A97\u53E3\u8C03\u6574\u8868\u683C"
          ] })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldRow, { label: "", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { style: { fontSize: 12, display: "flex", gap: 6, alignItems: "center" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", "aria-label": "\u4E3A\u65B0\u8868\u683C\u8BB0\u5FC6\u6B64\u5C3A\u5BF8", checked: remember, onChange: (e) => setRemember(e.target.checked) }),
          "\u4E3A\u65B0\u8868\u683C\u8BB0\u5FC6\u6B64\u5C3A\u5BF8"
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: onClose, children: "\u53D6\u6D88" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              className: "w-primary-btn",
              onClick: () => onInsert(cols, rows, autofit, autofit === "fixed-value" ? fixedWidth : null, remember),
              children: "\u786E\u5B9A"
            }
          )
        ] })
      ]
    }
  ) });
}
function InsertTableGrid({ onPick }) {
  const [hover, setHover] = (0, import_react.useState)(null);
  const maxR = 8;
  const maxC = 10;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { role: "menu", "aria-label": "\u63D2\u5165\u8868\u683C\u7F51\u683C", style: { padding: 8 }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "div",
      {
        style: { display: "grid", gridTemplateColumns: `repeat(${maxC}, 18px)`, gap: 2 },
        onMouseLeave: () => setHover(null),
        children: Array.from({ length: maxR * maxC }, (_, i) => {
          const r = Math.floor(i / maxC);
          const c = i % maxC;
          const active = hover && r < hover.r && c < hover.c;
          return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              role: "menuitem",
              "aria-label": `\u63D2\u5165 ${r + 1} \u884C \xD7 ${c + 1} \u5217\u8868\u683C`,
              onMouseEnter: () => setHover({ r: r + 1, c: c + 1 }),
              onClick: () => onPick(r + 1, c + 1),
              style: {
                width: 18,
                height: 18,
                border: `1px solid ${active ? "var(--accent, #2b579a)" : "var(--border, #bbb)"}`,
                background: active ? "var(--accent-soft, rgba(43,87,154,0.25))" : "transparent",
                padding: 0,
                cursor: "pointer"
              }
            },
            i
          );
        })
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 11, color: "var(--text-muted, #888)", marginTop: 6, textAlign: "center" }, children: hover ? `${hover.c} \u5217 \xD7 ${hover.r} \u884C` : "\u62D6\u52A8\u9009\u62E9\u8868\u683C\u5C3A\u5BF8" })
  ] });
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DeleteCellsDialog,
  InsertTableDialogEx,
  InsertTableGrid,
  SplitCellDialog,
  TablePropertiesDialog
});
/*! Bundled license information:

react/cjs/react.production.min.js:
  (**
   * @license React
   * react.production.min.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react/cjs/react-jsx-runtime.production.min.js:
  (**
   * @license React
   * react-jsx-runtime.production.min.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)
*/
