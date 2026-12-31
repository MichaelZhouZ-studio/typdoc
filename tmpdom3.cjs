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

// node_modules/react-dom/cjs/react-dom-server-legacy.node.production.min.js
var require_react_dom_server_legacy_node_production_min = __commonJS({
  "node_modules/react-dom/cjs/react-dom-server-legacy.node.production.min.js"(exports2) {
    "use strict";
    var ea = require_react();
    var fa = require("stream");
    var n = Object.prototype.hasOwnProperty;
    var ha = /^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/;
    var ia = {};
    var ja = {};
    function ka(a) {
      if (n.call(ja, a)) return true;
      if (n.call(ia, a)) return false;
      if (ha.test(a)) return ja[a] = true;
      ia[a] = true;
      return false;
    }
    function q(a, b, c, d, f, e, g) {
      this.acceptsBooleans = 2 === b || 3 === b || 4 === b;
      this.attributeName = d;
      this.attributeNamespace = f;
      this.mustUseProperty = c;
      this.propertyName = a;
      this.type = b;
      this.sanitizeURL = e;
      this.removeEmptyString = g;
    }
    var r = {};
    "children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(a) {
      r[a] = new q(a, 0, false, a, null, false, false);
    });
    [["acceptCharset", "accept-charset"], ["className", "class"], ["htmlFor", "for"], ["httpEquiv", "http-equiv"]].forEach(function(a) {
      var b = a[0];
      r[b] = new q(b, 1, false, a[1], null, false, false);
    });
    ["contentEditable", "draggable", "spellCheck", "value"].forEach(function(a) {
      r[a] = new q(a, 2, false, a.toLowerCase(), null, false, false);
    });
    ["autoReverse", "externalResourcesRequired", "focusable", "preserveAlpha"].forEach(function(a) {
      r[a] = new q(a, 2, false, a, null, false, false);
    });
    "allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(a) {
      r[a] = new q(a, 3, false, a.toLowerCase(), null, false, false);
    });
    ["checked", "multiple", "muted", "selected"].forEach(function(a) {
      r[a] = new q(a, 3, true, a, null, false, false);
    });
    ["capture", "download"].forEach(function(a) {
      r[a] = new q(a, 4, false, a, null, false, false);
    });
    ["cols", "rows", "size", "span"].forEach(function(a) {
      r[a] = new q(a, 6, false, a, null, false, false);
    });
    ["rowSpan", "start"].forEach(function(a) {
      r[a] = new q(a, 5, false, a.toLowerCase(), null, false, false);
    });
    var la = /[\-:]([a-z])/g;
    function ma(a) {
      return a[1].toUpperCase();
    }
    "accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(a) {
      var b = a.replace(
        la,
        ma
      );
      r[b] = new q(b, 1, false, a, null, false, false);
    });
    "xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(a) {
      var b = a.replace(la, ma);
      r[b] = new q(b, 1, false, a, "http://www.w3.org/1999/xlink", false, false);
    });
    ["xml:base", "xml:lang", "xml:space"].forEach(function(a) {
      var b = a.replace(la, ma);
      r[b] = new q(b, 1, false, a, "http://www.w3.org/XML/1998/namespace", false, false);
    });
    ["tabIndex", "crossOrigin"].forEach(function(a) {
      r[a] = new q(a, 1, false, a.toLowerCase(), null, false, false);
    });
    r.xlinkHref = new q("xlinkHref", 1, false, "xlink:href", "http://www.w3.org/1999/xlink", true, false);
    ["src", "href", "action", "formAction"].forEach(function(a) {
      r[a] = new q(a, 1, false, a.toLowerCase(), null, true, true);
    });
    var t = {
      animationIterationCount: true,
      aspectRatio: true,
      borderImageOutset: true,
      borderImageSlice: true,
      borderImageWidth: true,
      boxFlex: true,
      boxFlexGroup: true,
      boxOrdinalGroup: true,
      columnCount: true,
      columns: true,
      flex: true,
      flexGrow: true,
      flexPositive: true,
      flexShrink: true,
      flexNegative: true,
      flexOrder: true,
      gridArea: true,
      gridRow: true,
      gridRowEnd: true,
      gridRowSpan: true,
      gridRowStart: true,
      gridColumn: true,
      gridColumnEnd: true,
      gridColumnSpan: true,
      gridColumnStart: true,
      fontWeight: true,
      lineClamp: true,
      lineHeight: true,
      opacity: true,
      order: true,
      orphans: true,
      tabSize: true,
      widows: true,
      zIndex: true,
      zoom: true,
      fillOpacity: true,
      floodOpacity: true,
      stopOpacity: true,
      strokeDasharray: true,
      strokeDashoffset: true,
      strokeMiterlimit: true,
      strokeOpacity: true,
      strokeWidth: true
    };
    var na = ["Webkit", "ms", "Moz", "O"];
    Object.keys(t).forEach(function(a) {
      na.forEach(function(b) {
        b = b + a.charAt(0).toUpperCase() + a.substring(1);
        t[b] = t[a];
      });
    });
    var oa = /["'&<>]/;
    function u(a) {
      if ("boolean" === typeof a || "number" === typeof a) return "" + a;
      a = "" + a;
      var b = oa.exec(a);
      if (b) {
        var c = "", d, f = 0;
        for (d = b.index; d < a.length; d++) {
          switch (a.charCodeAt(d)) {
            case 34:
              b = "&quot;";
              break;
            case 38:
              b = "&amp;";
              break;
            case 39:
              b = "&#x27;";
              break;
            case 60:
              b = "&lt;";
              break;
            case 62:
              b = "&gt;";
              break;
            default:
              continue;
          }
          f !== d && (c += a.substring(f, d));
          f = d + 1;
          c += b;
        }
        a = f !== d ? c + a.substring(f, d) : c;
      }
      return a;
    }
    var pa = /([A-Z])/g;
    var qa = /^ms-/;
    var ra = Array.isArray;
    function v(a, b) {
      return { insertionMode: a, selectedValue: b };
    }
    function sa(a, b, c) {
      switch (b) {
        case "select":
          return v(1, null != c.value ? c.value : c.defaultValue);
        case "svg":
          return v(2, null);
        case "math":
          return v(3, null);
        case "foreignObject":
          return v(1, null);
        case "table":
          return v(4, null);
        case "thead":
        case "tbody":
        case "tfoot":
          return v(5, null);
        case "colgroup":
          return v(7, null);
        case "tr":
          return v(6, null);
      }
      return 4 <= a.insertionMode || 0 === a.insertionMode ? v(1, null) : a;
    }
    var ta = /* @__PURE__ */ new Map();
    function ua(a, b, c) {
      if ("object" !== typeof c) throw Error("The `style` prop expects a mapping from style properties to values, not a string. For example, style={{marginRight: spacing + 'em'}} when using JSX.");
      b = true;
      for (var d in c) if (n.call(c, d)) {
        var f = c[d];
        if (null != f && "boolean" !== typeof f && "" !== f) {
          if (0 === d.indexOf("--")) {
            var e = u(d);
            f = u(("" + f).trim());
          } else {
            e = d;
            var g = ta.get(e);
            void 0 !== g ? e = g : (g = u(e.replace(pa, "-$1").toLowerCase().replace(qa, "-ms-")), ta.set(e, g), e = g);
            f = "number" === typeof f ? 0 === f || n.call(
              t,
              d
            ) ? "" + f : f + "px" : u(("" + f).trim());
          }
          b ? (b = false, a.push(' style="', e, ":", f)) : a.push(";", e, ":", f);
        }
      }
      b || a.push('"');
    }
    function w(a, b, c, d) {
      switch (c) {
        case "style":
          ua(a, b, d);
          return;
        case "defaultValue":
        case "defaultChecked":
        case "innerHTML":
        case "suppressContentEditableWarning":
        case "suppressHydrationWarning":
          return;
      }
      if (!(2 < c.length) || "o" !== c[0] && "O" !== c[0] || "n" !== c[1] && "N" !== c[1]) {
        if (b = r.hasOwnProperty(c) ? r[c] : null, null !== b) {
          switch (typeof d) {
            case "function":
            case "symbol":
              return;
            case "boolean":
              if (!b.acceptsBooleans) return;
          }
          c = b.attributeName;
          switch (b.type) {
            case 3:
              d && a.push(" ", c, '=""');
              break;
            case 4:
              true === d ? a.push(" ", c, '=""') : false !== d && a.push(" ", c, '="', u(d), '"');
              break;
            case 5:
              isNaN(d) || a.push(" ", c, '="', u(d), '"');
              break;
            case 6:
              !isNaN(d) && 1 <= d && a.push(" ", c, '="', u(d), '"');
              break;
            default:
              b.sanitizeURL && (d = "" + d), a.push(" ", c, '="', u(d), '"');
          }
        } else if (ka(c)) {
          switch (typeof d) {
            case "function":
            case "symbol":
              return;
            case "boolean":
              if (b = c.toLowerCase().slice(0, 5), "data-" !== b && "aria-" !== b) return;
          }
          a.push(" ", c, '="', u(d), '"');
        }
      }
    }
    function x(a, b, c) {
      if (null != b) {
        if (null != c) throw Error("Can only set one of `children` or `props.dangerouslySetInnerHTML`.");
        if ("object" !== typeof b || !("__html" in b)) throw Error("`props.dangerouslySetInnerHTML` must be in the form `{__html: ...}`. Please visit https://reactjs.org/link/dangerously-set-inner-html for more information.");
        b = b.__html;
        null !== b && void 0 !== b && a.push("" + b);
      }
    }
    function va(a) {
      var b = "";
      ea.Children.forEach(a, function(a2) {
        null != a2 && (b += a2);
      });
      return b;
    }
    function wa(a, b, c, d) {
      a.push(z(c));
      var f = c = null, e;
      for (e in b) if (n.call(b, e)) {
        var g = b[e];
        if (null != g) switch (e) {
          case "children":
            c = g;
            break;
          case "dangerouslySetInnerHTML":
            f = g;
            break;
          default:
            w(a, d, e, g);
        }
      }
      a.push(">");
      x(a, f, c);
      return "string" === typeof c ? (a.push(u(c)), null) : c;
    }
    var xa = /^[a-zA-Z][a-zA-Z:_\.\-\d]*$/;
    var ya = /* @__PURE__ */ new Map();
    function z(a) {
      var b = ya.get(a);
      if (void 0 === b) {
        if (!xa.test(a)) throw Error("Invalid tag: " + a);
        b = "<" + a;
        ya.set(a, b);
      }
      return b;
    }
    function za(a, b, c, d, f) {
      switch (b) {
        case "select":
          a.push(z("select"));
          var e = null, g = null;
          for (l in c) if (n.call(c, l)) {
            var h = c[l];
            if (null != h) switch (l) {
              case "children":
                e = h;
                break;
              case "dangerouslySetInnerHTML":
                g = h;
                break;
              case "defaultValue":
              case "value":
                break;
              default:
                w(a, d, l, h);
            }
          }
          a.push(">");
          x(a, g, e);
          return e;
        case "option":
          g = f.selectedValue;
          a.push(z("option"));
          var k = h = null, m = null;
          var l = null;
          for (e in c) if (n.call(c, e)) {
            var p = c[e];
            if (null != p) switch (e) {
              case "children":
                h = p;
                break;
              case "selected":
                m = p;
                break;
              case "dangerouslySetInnerHTML":
                l = p;
                break;
              case "value":
                k = p;
              default:
                w(a, d, e, p);
            }
          }
          if (null != g) if (c = null !== k ? "" + k : va(h), ra(g)) for (d = 0; d < g.length; d++) {
            if ("" + g[d] === c) {
              a.push(' selected=""');
              break;
            }
          }
          else "" + g === c && a.push(' selected=""');
          else m && a.push(' selected=""');
          a.push(">");
          x(a, l, h);
          return h;
        case "textarea":
          a.push(z("textarea"));
          l = g = e = null;
          for (h in c) if (n.call(c, h) && (k = c[h], null != k)) switch (h) {
            case "children":
              l = k;
              break;
            case "value":
              e = k;
              break;
            case "defaultValue":
              g = k;
              break;
            case "dangerouslySetInnerHTML":
              throw Error("`dangerouslySetInnerHTML` does not make sense on <textarea>.");
            default:
              w(a, d, h, k);
          }
          null === e && null !== g && (e = g);
          a.push(">");
          if (null != l) {
            if (null != e) throw Error("If you supply `defaultValue` on a <textarea>, do not pass children.");
            if (ra(l) && 1 < l.length) throw Error("<textarea> can only have at most one child.");
            e = "" + l;
          }
          "string" === typeof e && "\n" === e[0] && a.push("\n");
          null !== e && a.push(u("" + e));
          return null;
        case "input":
          a.push(z("input"));
          k = l = h = e = null;
          for (g in c) if (n.call(c, g) && (m = c[g], null != m)) switch (g) {
            case "children":
            case "dangerouslySetInnerHTML":
              throw Error("input is a self-closing tag and must neither have `children` nor use `dangerouslySetInnerHTML`.");
            case "defaultChecked":
              k = m;
              break;
            case "defaultValue":
              h = m;
              break;
            case "checked":
              l = m;
              break;
            case "value":
              e = m;
              break;
            default:
              w(a, d, g, m);
          }
          null !== l ? w(a, d, "checked", l) : null !== k && w(a, d, "checked", k);
          null !== e ? w(a, d, "value", e) : null !== h && w(a, d, "value", h);
          a.push("/>");
          return null;
        case "menuitem":
          a.push(z("menuitem"));
          for (var B in c) if (n.call(c, B) && (e = c[B], null != e)) switch (B) {
            case "children":
            case "dangerouslySetInnerHTML":
              throw Error("menuitems cannot have `children` nor `dangerouslySetInnerHTML`.");
            default:
              w(
                a,
                d,
                B,
                e
              );
          }
          a.push(">");
          return null;
        case "title":
          a.push(z("title"));
          e = null;
          for (p in c) if (n.call(c, p) && (g = c[p], null != g)) switch (p) {
            case "children":
              e = g;
              break;
            case "dangerouslySetInnerHTML":
              throw Error("`dangerouslySetInnerHTML` does not make sense on <title>.");
            default:
              w(a, d, p, g);
          }
          a.push(">");
          return e;
        case "listing":
        case "pre":
          a.push(z(b));
          g = e = null;
          for (k in c) if (n.call(c, k) && (h = c[k], null != h)) switch (k) {
            case "children":
              e = h;
              break;
            case "dangerouslySetInnerHTML":
              g = h;
              break;
            default:
              w(a, d, k, h);
          }
          a.push(">");
          if (null != g) {
            if (null != e) throw Error("Can only set one of `children` or `props.dangerouslySetInnerHTML`.");
            if ("object" !== typeof g || !("__html" in g)) throw Error("`props.dangerouslySetInnerHTML` must be in the form `{__html: ...}`. Please visit https://reactjs.org/link/dangerously-set-inner-html for more information.");
            c = g.__html;
            null !== c && void 0 !== c && ("string" === typeof c && 0 < c.length && "\n" === c[0] ? a.push("\n", c) : a.push("" + c));
          }
          "string" === typeof e && "\n" === e[0] && a.push("\n");
          return e;
        case "area":
        case "base":
        case "br":
        case "col":
        case "embed":
        case "hr":
        case "img":
        case "keygen":
        case "link":
        case "meta":
        case "param":
        case "source":
        case "track":
        case "wbr":
          a.push(z(b));
          for (var C in c) if (n.call(c, C) && (e = c[C], null != e)) switch (C) {
            case "children":
            case "dangerouslySetInnerHTML":
              throw Error(b + " is a self-closing tag and must neither have `children` nor use `dangerouslySetInnerHTML`.");
            default:
              w(a, d, C, e);
          }
          a.push("/>");
          return null;
        case "annotation-xml":
        case "color-profile":
        case "font-face":
        case "font-face-src":
        case "font-face-uri":
        case "font-face-format":
        case "font-face-name":
        case "missing-glyph":
          return wa(a, c, b, d);
        case "html":
          return 0 === f.insertionMode && a.push("<!DOCTYPE html>"), wa(a, c, b, d);
        default:
          if (-1 === b.indexOf("-") && "string" !== typeof c.is) return wa(a, c, b, d);
          a.push(z(b));
          g = e = null;
          for (m in c) if (n.call(c, m) && (h = c[m], null != h)) switch (m) {
            case "children":
              e = h;
              break;
            case "dangerouslySetInnerHTML":
              g = h;
              break;
            case "style":
              ua(a, d, h);
              break;
            case "suppressContentEditableWarning":
            case "suppressHydrationWarning":
              break;
            default:
              ka(m) && "function" !== typeof h && "symbol" !== typeof h && a.push(" ", m, '="', u(h), '"');
          }
          a.push(">");
          x(a, g, e);
          return e;
      }
    }
    function Aa(a, b, c) {
      a.push('<!--$?--><template id="');
      if (null === c) throw Error("An ID must have been assigned before we can complete the boundary.");
      a.push(c);
      return a.push('"></template>');
    }
    function Ba(a, b, c, d) {
      switch (c.insertionMode) {
        case 0:
        case 1:
          return a.push('<div hidden id="'), a.push(b.segmentPrefix), b = d.toString(16), a.push(b), a.push('">');
        case 2:
          return a.push('<svg aria-hidden="true" style="display:none" id="'), a.push(b.segmentPrefix), b = d.toString(16), a.push(b), a.push('">');
        case 3:
          return a.push('<math aria-hidden="true" style="display:none" id="'), a.push(b.segmentPrefix), b = d.toString(16), a.push(b), a.push('">');
        case 4:
          return a.push('<table hidden id="'), a.push(b.segmentPrefix), b = d.toString(16), a.push(b), a.push('">');
        case 5:
          return a.push('<table hidden><tbody id="'), a.push(b.segmentPrefix), b = d.toString(16), a.push(b), a.push('">');
        case 6:
          return a.push('<table hidden><tr id="'), a.push(b.segmentPrefix), b = d.toString(16), a.push(b), a.push('">');
        case 7:
          return a.push('<table hidden><colgroup id="'), a.push(b.segmentPrefix), b = d.toString(16), a.push(b), a.push('">');
        default:
          throw Error("Unknown insertion mode. This is a bug in React.");
      }
    }
    function Ca(a, b) {
      switch (b.insertionMode) {
        case 0:
        case 1:
          return a.push("</div>");
        case 2:
          return a.push("</svg>");
        case 3:
          return a.push("</math>");
        case 4:
          return a.push("</table>");
        case 5:
          return a.push("</tbody></table>");
        case 6:
          return a.push("</tr></table>");
        case 7:
          return a.push("</colgroup></table>");
        default:
          throw Error("Unknown insertion mode. This is a bug in React.");
      }
    }
    var Da = /[<\u2028\u2029]/g;
    function Ea(a) {
      return JSON.stringify(a).replace(Da, function(a2) {
        switch (a2) {
          case "<":
            return "\\u003c";
          case "\u2028":
            return "\\u2028";
          case "\u2029":
            return "\\u2029";
          default:
            throw Error("escapeJSStringsForInstructionScripts encountered a match it does not know how to replace. this means the match regex and the replacement characters are no longer in sync. This is a bug in React");
        }
      });
    }
    function Fa(a, b) {
      b = void 0 === b ? "" : b;
      return { bootstrapChunks: [], startInlineScript: "<script>", placeholderPrefix: b + "P:", segmentPrefix: b + "S:", boundaryPrefix: b + "B:", idPrefix: b, nextSuspenseID: 0, sentCompleteSegmentFunction: false, sentCompleteBoundaryFunction: false, sentClientRenderFunction: false, generateStaticMarkup: a };
    }
    function Ga() {
      return { insertionMode: 1, selectedValue: null };
    }
    function Ha(a, b, c, d) {
      if (c.generateStaticMarkup) return a.push(u(b)), false;
      "" === b ? a = d : (d && a.push("<!-- -->"), a.push(u(b)), a = true);
      return a;
    }
    var A = Object.assign;
    var Ia = Symbol.for("react.element");
    var Ja = Symbol.for("react.portal");
    var Ka = Symbol.for("react.fragment");
    var La = Symbol.for("react.strict_mode");
    var Ma = Symbol.for("react.profiler");
    var Na = Symbol.for("react.provider");
    var Oa = Symbol.for("react.context");
    var Pa = Symbol.for("react.forward_ref");
    var Qa = Symbol.for("react.suspense");
    var Ra = Symbol.for("react.suspense_list");
    var Sa = Symbol.for("react.memo");
    var Ta = Symbol.for("react.lazy");
    var Ua = Symbol.for("react.scope");
    var Va = Symbol.for("react.debug_trace_mode");
    var Wa = Symbol.for("react.legacy_hidden");
    var Xa = Symbol.for("react.default_value");
    var Ya = Symbol.iterator;
    function Za(a) {
      if (null == a) return null;
      if ("function" === typeof a) return a.displayName || a.name || null;
      if ("string" === typeof a) return a;
      switch (a) {
        case Ka:
          return "Fragment";
        case Ja:
          return "Portal";
        case Ma:
          return "Profiler";
        case La:
          return "StrictMode";
        case Qa:
          return "Suspense";
        case Ra:
          return "SuspenseList";
      }
      if ("object" === typeof a) switch (a.$$typeof) {
        case Oa:
          return (a.displayName || "Context") + ".Consumer";
        case Na:
          return (a._context.displayName || "Context") + ".Provider";
        case Pa:
          var b = a.render;
          a = a.displayName;
          a || (a = b.displayName || b.name || "", a = "" !== a ? "ForwardRef(" + a + ")" : "ForwardRef");
          return a;
        case Sa:
          return b = a.displayName || null, null !== b ? b : Za(a.type) || "Memo";
        case Ta:
          b = a._payload;
          a = a._init;
          try {
            return Za(a(b));
          } catch (c) {
          }
      }
      return null;
    }
    var $a = {};
    function ab(a, b) {
      a = a.contextTypes;
      if (!a) return $a;
      var c = {}, d;
      for (d in a) c[d] = b[d];
      return c;
    }
    var D = null;
    function E(a, b) {
      if (a !== b) {
        a.context._currentValue2 = a.parentValue;
        a = a.parent;
        var c = b.parent;
        if (null === a) {
          if (null !== c) throw Error("The stacks must reach the root at the same time. This is a bug in React.");
        } else {
          if (null === c) throw Error("The stacks must reach the root at the same time. This is a bug in React.");
          E(a, c);
        }
        b.context._currentValue2 = b.value;
      }
    }
    function bb(a) {
      a.context._currentValue2 = a.parentValue;
      a = a.parent;
      null !== a && bb(a);
    }
    function cb(a) {
      var b = a.parent;
      null !== b && cb(b);
      a.context._currentValue2 = a.value;
    }
    function db(a, b) {
      a.context._currentValue2 = a.parentValue;
      a = a.parent;
      if (null === a) throw Error("The depth must equal at least at zero before reaching the root. This is a bug in React.");
      a.depth === b.depth ? E(a, b) : db(a, b);
    }
    function eb(a, b) {
      var c = b.parent;
      if (null === c) throw Error("The depth must equal at least at zero before reaching the root. This is a bug in React.");
      a.depth === c.depth ? E(a, c) : eb(a, c);
      b.context._currentValue2 = b.value;
    }
    function F(a) {
      var b = D;
      b !== a && (null === b ? cb(a) : null === a ? bb(b) : b.depth === a.depth ? E(b, a) : b.depth > a.depth ? db(b, a) : eb(b, a), D = a);
    }
    var fb = { isMounted: function() {
      return false;
    }, enqueueSetState: function(a, b) {
      a = a._reactInternals;
      null !== a.queue && a.queue.push(b);
    }, enqueueReplaceState: function(a, b) {
      a = a._reactInternals;
      a.replace = true;
      a.queue = [b];
    }, enqueueForceUpdate: function() {
    } };
    function gb(a, b, c, d) {
      var f = void 0 !== a.state ? a.state : null;
      a.updater = fb;
      a.props = c;
      a.state = f;
      var e = { queue: [], replace: false };
      a._reactInternals = e;
      var g = b.contextType;
      a.context = "object" === typeof g && null !== g ? g._currentValue2 : d;
      g = b.getDerivedStateFromProps;
      "function" === typeof g && (g = g(c, f), f = null === g || void 0 === g ? f : A({}, f, g), a.state = f);
      if ("function" !== typeof b.getDerivedStateFromProps && "function" !== typeof a.getSnapshotBeforeUpdate && ("function" === typeof a.UNSAFE_componentWillMount || "function" === typeof a.componentWillMount)) if (b = a.state, "function" === typeof a.componentWillMount && a.componentWillMount(), "function" === typeof a.UNSAFE_componentWillMount && a.UNSAFE_componentWillMount(), b !== a.state && fb.enqueueReplaceState(a, a.state, null), null !== e.queue && 0 < e.queue.length) if (b = e.queue, g = e.replace, e.queue = null, e.replace = false, g && 1 === b.length) a.state = b[0];
      else {
        e = g ? b[0] : a.state;
        f = true;
        for (g = g ? 1 : 0; g < b.length; g++) {
          var h = b[g];
          h = "function" === typeof h ? h.call(a, e, c, d) : h;
          null != h && (f ? (f = false, e = A({}, e, h)) : A(e, h));
        }
        a.state = e;
      }
      else e.queue = null;
    }
    var hb = { id: 1, overflow: "" };
    function ib(a, b, c) {
      var d = a.id;
      a = a.overflow;
      var f = 32 - G(d) - 1;
      d &= ~(1 << f);
      c += 1;
      var e = 32 - G(b) + f;
      if (30 < e) {
        var g = f - f % 5;
        e = (d & (1 << g) - 1).toString(32);
        d >>= g;
        f -= g;
        return { id: 1 << 32 - G(b) + f | c << f | d, overflow: e + a };
      }
      return { id: 1 << e | c << f | d, overflow: a };
    }
    var G = Math.clz32 ? Math.clz32 : jb;
    var kb = Math.log;
    var lb = Math.LN2;
    function jb(a) {
      a >>>= 0;
      return 0 === a ? 32 : 31 - (kb(a) / lb | 0) | 0;
    }
    function mb(a, b) {
      return a === b && (0 !== a || 1 / a === 1 / b) || a !== a && b !== b;
    }
    var nb = "function" === typeof Object.is ? Object.is : mb;
    var H = null;
    var ob = null;
    var I = null;
    var J = null;
    var K = false;
    var L = false;
    var M = 0;
    var N = null;
    var O = 0;
    function P() {
      if (null === H) throw Error("Invalid hook call. Hooks can only be called inside of the body of a function component. This could happen for one of the following reasons:\n1. You might have mismatching versions of React and the renderer (such as React DOM)\n2. You might be breaking the Rules of Hooks\n3. You might have more than one copy of React in the same app\nSee https://reactjs.org/link/invalid-hook-call for tips about how to debug and fix this problem.");
      return H;
    }
    function rb() {
      if (0 < O) throw Error("Rendered more hooks than during the previous render");
      return { memoizedState: null, queue: null, next: null };
    }
    function sb() {
      null === J ? null === I ? (K = false, I = J = rb()) : (K = true, J = I) : null === J.next ? (K = false, J = J.next = rb()) : (K = true, J = J.next);
      return J;
    }
    function tb() {
      ob = H = null;
      L = false;
      I = null;
      O = 0;
      J = N = null;
    }
    function ub(a, b) {
      return "function" === typeof b ? b(a) : b;
    }
    function vb(a, b, c) {
      H = P();
      J = sb();
      if (K) {
        var d = J.queue;
        b = d.dispatch;
        if (null !== N && (c = N.get(d), void 0 !== c)) {
          N.delete(d);
          d = J.memoizedState;
          do
            d = a(d, c.action), c = c.next;
          while (null !== c);
          J.memoizedState = d;
          return [d, b];
        }
        return [J.memoizedState, b];
      }
      a = a === ub ? "function" === typeof b ? b() : b : void 0 !== c ? c(b) : b;
      J.memoizedState = a;
      a = J.queue = { last: null, dispatch: null };
      a = a.dispatch = wb.bind(null, H, a);
      return [J.memoizedState, a];
    }
    function xb(a, b) {
      H = P();
      J = sb();
      b = void 0 === b ? null : b;
      if (null !== J) {
        var c = J.memoizedState;
        if (null !== c && null !== b) {
          var d = c[1];
          a: if (null === d) d = false;
          else {
            for (var f = 0; f < d.length && f < b.length; f++) if (!nb(b[f], d[f])) {
              d = false;
              break a;
            }
            d = true;
          }
          if (d) return c[0];
        }
      }
      a = a();
      J.memoizedState = [a, b];
      return a;
    }
    function wb(a, b, c) {
      if (25 <= O) throw Error("Too many re-renders. React limits the number of renders to prevent an infinite loop.");
      if (a === H) if (L = true, a = { action: c, next: null }, null === N && (N = /* @__PURE__ */ new Map()), c = N.get(b), void 0 === c) N.set(b, a);
      else {
        for (b = c; null !== b.next; ) b = b.next;
        b.next = a;
      }
    }
    function yb() {
      throw Error("startTransition cannot be called during server rendering.");
    }
    function Q() {
    }
    var zb = { readContext: function(a) {
      return a._currentValue2;
    }, useContext: function(a) {
      P();
      return a._currentValue2;
    }, useMemo: xb, useReducer: vb, useRef: function(a) {
      H = P();
      J = sb();
      var b = J.memoizedState;
      return null === b ? (a = { current: a }, J.memoizedState = a) : b;
    }, useState: function(a) {
      return vb(ub, a);
    }, useInsertionEffect: Q, useLayoutEffect: function() {
    }, useCallback: function(a, b) {
      return xb(function() {
        return a;
      }, b);
    }, useImperativeHandle: Q, useEffect: Q, useDebugValue: Q, useDeferredValue: function(a) {
      P();
      return a;
    }, useTransition: function() {
      P();
      return [false, yb];
    }, useId: function() {
      var a = ob.treeContext;
      var b = a.overflow;
      a = a.id;
      a = (a & ~(1 << 32 - G(a) - 1)).toString(32) + b;
      var c = R;
      if (null === c) throw Error("Invalid hook call. Hooks can only be called inside of the body of a function component.");
      b = M++;
      a = ":" + c.idPrefix + "R" + a;
      0 < b && (a += "H" + b.toString(32));
      return a + ":";
    }, useMutableSource: function(a, b) {
      P();
      return b(a._source);
    }, useSyncExternalStore: function(a, b, c) {
      if (void 0 === c) throw Error("Missing getServerSnapshot, which is required for server-rendered content. Will revert to client rendering.");
      return c();
    } };
    var R = null;
    var Ab = ea.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
    function Bb(a) {
      console.error(a);
      return null;
    }
    function S() {
    }
    function Cb(a, b, c, d, f, e, g, h, k) {
      var m = [], l = /* @__PURE__ */ new Set();
      b = { destination: null, responseState: b, progressiveChunkSize: void 0 === d ? 12800 : d, status: 0, fatalError: null, nextSegmentId: 0, allPendingTasks: 0, pendingRootTasks: 0, completedRootSegment: null, abortableTasks: l, pingedTasks: m, clientRenderedBoundaries: [], completedBoundaries: [], partialBoundaries: [], onError: void 0 === f ? Bb : f, onAllReady: void 0 === e ? S : e, onShellReady: void 0 === g ? S : g, onShellError: void 0 === h ? S : h, onFatalError: void 0 === k ? S : k };
      c = T(b, 0, null, c, false, false);
      c.parentFlushed = true;
      a = Db(b, a, null, c, l, $a, null, hb);
      m.push(a);
      return b;
    }
    function Db(a, b, c, d, f, e, g, h) {
      a.allPendingTasks++;
      null === c ? a.pendingRootTasks++ : c.pendingTasks++;
      var k = { node: b, ping: function() {
        var b2 = a.pingedTasks;
        b2.push(k);
        1 === b2.length && Eb(a);
      }, blockedBoundary: c, blockedSegment: d, abortSet: f, legacyContext: e, context: g, treeContext: h };
      f.add(k);
      return k;
    }
    function T(a, b, c, d, f, e) {
      return { status: 0, id: -1, index: b, parentFlushed: false, chunks: [], children: [], formatContext: d, boundary: c, lastPushedText: f, textEmbedded: e };
    }
    function U(a, b) {
      a = a.onError(b);
      if (null != a && "string" !== typeof a) throw Error('onError returned something with a type other than "string". onError should return a string and may return null or undefined but must not return anything else. It received something of type "' + typeof a + '" instead');
      return a;
    }
    function V(a, b) {
      var c = a.onShellError;
      c(b);
      c = a.onFatalError;
      c(b);
      null !== a.destination ? (a.status = 2, a.destination.destroy(b)) : (a.status = 1, a.fatalError = b);
    }
    function Fb(a, b, c, d, f) {
      H = {};
      ob = b;
      M = 0;
      for (a = c(d, f); L; ) L = false, M = 0, O += 1, J = null, a = c(d, f);
      tb();
      return a;
    }
    function Gb(a, b, c, d) {
      var f = c.render(), e = d.childContextTypes;
      if (null !== e && void 0 !== e) {
        var g = b.legacyContext;
        if ("function" !== typeof c.getChildContext) d = g;
        else {
          c = c.getChildContext();
          for (var h in c) if (!(h in e)) throw Error((Za(d) || "Unknown") + '.getChildContext(): key "' + h + '" is not defined in childContextTypes.');
          d = A({}, g, c);
        }
        b.legacyContext = d;
        W(a, b, f);
        b.legacyContext = g;
      } else W(a, b, f);
    }
    function Hb(a, b) {
      if (a && a.defaultProps) {
        b = A({}, b);
        a = a.defaultProps;
        for (var c in a) void 0 === b[c] && (b[c] = a[c]);
        return b;
      }
      return b;
    }
    function Ib(a, b, c, d, f) {
      if ("function" === typeof c) if (c.prototype && c.prototype.isReactComponent) {
        f = ab(c, b.legacyContext);
        var e = c.contextType;
        e = new c(d, "object" === typeof e && null !== e ? e._currentValue2 : f);
        gb(e, c, d, f);
        Gb(a, b, e, c);
      } else {
        e = ab(c, b.legacyContext);
        f = Fb(a, b, c, d, e);
        var g = 0 !== M;
        if ("object" === typeof f && null !== f && "function" === typeof f.render && void 0 === f.$$typeof) gb(f, c, d, e), Gb(a, b, f, c);
        else if (g) {
          d = b.treeContext;
          b.treeContext = ib(d, 1, 0);
          try {
            W(a, b, f);
          } finally {
            b.treeContext = d;
          }
        } else W(a, b, f);
      }
      else if ("string" === typeof c) {
        f = b.blockedSegment;
        e = za(f.chunks, c, d, a.responseState, f.formatContext);
        f.lastPushedText = false;
        g = f.formatContext;
        f.formatContext = sa(g, c, d);
        Jb(a, b, e);
        f.formatContext = g;
        switch (c) {
          case "area":
          case "base":
          case "br":
          case "col":
          case "embed":
          case "hr":
          case "img":
          case "input":
          case "keygen":
          case "link":
          case "meta":
          case "param":
          case "source":
          case "track":
          case "wbr":
            break;
          default:
            f.chunks.push("</", c, ">");
        }
        f.lastPushedText = false;
      } else {
        switch (c) {
          case Wa:
          case Va:
          case La:
          case Ma:
          case Ka:
            W(a, b, d.children);
            return;
          case Ra:
            W(a, b, d.children);
            return;
          case Ua:
            throw Error("ReactDOMServer does not yet support scope components.");
          case Qa:
            a: {
              c = b.blockedBoundary;
              f = b.blockedSegment;
              e = d.fallback;
              d = d.children;
              g = /* @__PURE__ */ new Set();
              var h = { id: null, rootSegmentID: -1, parentFlushed: false, pendingTasks: 0, forceClientRender: false, completedSegments: [], byteSize: 0, fallbackAbortableTasks: g, errorDigest: null }, k = T(a, f.chunks.length, h, f.formatContext, false, false);
              f.children.push(k);
              f.lastPushedText = false;
              var m = T(a, 0, null, f.formatContext, false, false);
              m.parentFlushed = true;
              b.blockedBoundary = h;
              b.blockedSegment = m;
              try {
                if (Jb(a, b, d), a.responseState.generateStaticMarkup || m.lastPushedText && m.textEmbedded && m.chunks.push("<!-- -->"), m.status = 1, X(h, m), 0 === h.pendingTasks) break a;
              } catch (l) {
                m.status = 4, h.forceClientRender = true, h.errorDigest = U(a, l);
              } finally {
                b.blockedBoundary = c, b.blockedSegment = f;
              }
              b = Db(a, e, c, k, g, b.legacyContext, b.context, b.treeContext);
              a.pingedTasks.push(b);
            }
            return;
        }
        if ("object" === typeof c && null !== c) switch (c.$$typeof) {
          case Pa:
            d = Fb(a, b, c.render, d, f);
            if (0 !== M) {
              c = b.treeContext;
              b.treeContext = ib(c, 1, 0);
              try {
                W(a, b, d);
              } finally {
                b.treeContext = c;
              }
            } else W(a, b, d);
            return;
          case Sa:
            c = c.type;
            d = Hb(c, d);
            Ib(a, b, c, d, f);
            return;
          case Na:
            f = d.children;
            c = c._context;
            d = d.value;
            e = c._currentValue2;
            c._currentValue2 = d;
            g = D;
            D = d = { parent: g, depth: null === g ? 0 : g.depth + 1, context: c, parentValue: e, value: d };
            b.context = d;
            W(a, b, f);
            a = D;
            if (null === a) throw Error("Tried to pop a Context at the root of the app. This is a bug in React.");
            d = a.parentValue;
            a.context._currentValue2 = d === Xa ? a.context._defaultValue : d;
            a = D = a.parent;
            b.context = a;
            return;
          case Oa:
            d = d.children;
            d = d(c._currentValue2);
            W(a, b, d);
            return;
          case Ta:
            f = c._init;
            c = f(c._payload);
            d = Hb(c, d);
            Ib(a, b, c, d, void 0);
            return;
        }
        throw Error("Element type is invalid: expected a string (for built-in components) or a class/function (for composite components) but got: " + ((null == c ? c : typeof c) + "."));
      }
    }
    function W(a, b, c) {
      b.node = c;
      if ("object" === typeof c && null !== c) {
        switch (c.$$typeof) {
          case Ia:
            Ib(a, b, c.type, c.props, c.ref);
            return;
          case Ja:
            throw Error("Portals are not currently supported by the server renderer. Render them conditionally so that they only appear on the client render.");
          case Ta:
            var d = c._init;
            c = d(c._payload);
            W(a, b, c);
            return;
        }
        if (ra(c)) {
          Kb(a, b, c);
          return;
        }
        null === c || "object" !== typeof c ? d = null : (d = Ya && c[Ya] || c["@@iterator"], d = "function" === typeof d ? d : null);
        if (d && (d = d.call(c))) {
          c = d.next();
          if (!c.done) {
            var f = [];
            do
              f.push(c.value), c = d.next();
            while (!c.done);
            Kb(a, b, f);
          }
          return;
        }
        a = Object.prototype.toString.call(c);
        throw Error("Objects are not valid as a React child (found: " + ("[object Object]" === a ? "object with keys {" + Object.keys(c).join(", ") + "}" : a) + "). If you meant to render a collection of children, use an array instead.");
      }
      "string" === typeof c ? (d = b.blockedSegment, d.lastPushedText = Ha(b.blockedSegment.chunks, c, a.responseState, d.lastPushedText)) : "number" === typeof c && (d = b.blockedSegment, d.lastPushedText = Ha(
        b.blockedSegment.chunks,
        "" + c,
        a.responseState,
        d.lastPushedText
      ));
    }
    function Kb(a, b, c) {
      for (var d = c.length, f = 0; f < d; f++) {
        var e = b.treeContext;
        b.treeContext = ib(e, d, f);
        try {
          Jb(a, b, c[f]);
        } finally {
          b.treeContext = e;
        }
      }
    }
    function Jb(a, b, c) {
      var d = b.blockedSegment.formatContext, f = b.legacyContext, e = b.context;
      try {
        return W(a, b, c);
      } catch (k) {
        if (tb(), "object" === typeof k && null !== k && "function" === typeof k.then) {
          c = k;
          var g = b.blockedSegment, h = T(a, g.chunks.length, null, g.formatContext, g.lastPushedText, true);
          g.children.push(h);
          g.lastPushedText = false;
          a = Db(a, b.node, b.blockedBoundary, h, b.abortSet, b.legacyContext, b.context, b.treeContext).ping;
          c.then(a, a);
          b.blockedSegment.formatContext = d;
          b.legacyContext = f;
          b.context = e;
          F(e);
        } else throw b.blockedSegment.formatContext = d, b.legacyContext = f, b.context = e, F(e), k;
      }
    }
    function Lb(a) {
      var b = a.blockedBoundary;
      a = a.blockedSegment;
      a.status = 3;
      Mb(this, b, a);
    }
    function Nb(a, b, c) {
      var d = a.blockedBoundary;
      a.blockedSegment.status = 3;
      null === d ? (b.allPendingTasks--, 2 !== b.status && (b.status = 2, null !== b.destination && b.destination.push(null))) : (d.pendingTasks--, d.forceClientRender || (d.forceClientRender = true, d.errorDigest = b.onError(void 0 === c ? Error("The render was aborted by the server without a reason.") : c), d.parentFlushed && b.clientRenderedBoundaries.push(d)), d.fallbackAbortableTasks.forEach(function(a2) {
        return Nb(a2, b, c);
      }), d.fallbackAbortableTasks.clear(), b.allPendingTasks--, 0 === b.allPendingTasks && (a = b.onAllReady, a()));
    }
    function X(a, b) {
      if (0 === b.chunks.length && 1 === b.children.length && null === b.children[0].boundary) {
        var c = b.children[0];
        c.id = b.id;
        c.parentFlushed = true;
        1 === c.status && X(a, c);
      } else a.completedSegments.push(b);
    }
    function Mb(a, b, c) {
      if (null === b) {
        if (c.parentFlushed) {
          if (null !== a.completedRootSegment) throw Error("There can only be one root segment. This is a bug in React.");
          a.completedRootSegment = c;
        }
        a.pendingRootTasks--;
        0 === a.pendingRootTasks && (a.onShellError = S, b = a.onShellReady, b());
      } else b.pendingTasks--, b.forceClientRender || (0 === b.pendingTasks ? (c.parentFlushed && 1 === c.status && X(b, c), b.parentFlushed && a.completedBoundaries.push(b), b.fallbackAbortableTasks.forEach(Lb, a), b.fallbackAbortableTasks.clear()) : c.parentFlushed && 1 === c.status && (X(b, c), 1 === b.completedSegments.length && b.parentFlushed && a.partialBoundaries.push(b)));
      a.allPendingTasks--;
      0 === a.allPendingTasks && (a = a.onAllReady, a());
    }
    function Eb(a) {
      if (2 !== a.status) {
        var b = D, c = Ab.current;
        Ab.current = zb;
        var d = R;
        R = a.responseState;
        try {
          var f = a.pingedTasks, e;
          for (e = 0; e < f.length; e++) {
            var g = f[e];
            var h = a, k = g.blockedSegment;
            if (0 === k.status) {
              F(g.context);
              try {
                W(h, g, g.node), h.responseState.generateStaticMarkup || k.lastPushedText && k.textEmbedded && k.chunks.push("<!-- -->"), g.abortSet.delete(g), k.status = 1, Mb(h, g.blockedBoundary, k);
              } catch (y) {
                if (tb(), "object" === typeof y && null !== y && "function" === typeof y.then) {
                  var m = g.ping;
                  y.then(m, m);
                } else {
                  g.abortSet.delete(g);
                  k.status = 4;
                  var l = g.blockedBoundary, p = y, B = U(h, p);
                  null === l ? V(h, p) : (l.pendingTasks--, l.forceClientRender || (l.forceClientRender = true, l.errorDigest = B, l.parentFlushed && h.clientRenderedBoundaries.push(l)));
                  h.allPendingTasks--;
                  if (0 === h.allPendingTasks) {
                    var C = h.onAllReady;
                    C();
                  }
                }
              } finally {
              }
            }
          }
          f.splice(0, e);
          null !== a.destination && Ob(a, a.destination);
        } catch (y) {
          U(a, y), V(a, y);
        } finally {
          R = d, Ab.current = c, c === zb && F(b);
        }
      }
    }
    function Y(a, b, c) {
      c.parentFlushed = true;
      switch (c.status) {
        case 0:
          var d = c.id = a.nextSegmentId++;
          c.lastPushedText = false;
          c.textEmbedded = false;
          a = a.responseState;
          b.push('<template id="');
          b.push(a.placeholderPrefix);
          a = d.toString(16);
          b.push(a);
          return b.push('"></template>');
        case 1:
          c.status = 2;
          var f = true;
          d = c.chunks;
          var e = 0;
          c = c.children;
          for (var g = 0; g < c.length; g++) {
            for (f = c[g]; e < f.index; e++) b.push(d[e]);
            f = Z(a, b, f);
          }
          for (; e < d.length - 1; e++) b.push(d[e]);
          e < d.length && (f = b.push(d[e]));
          return f;
        default:
          throw Error("Aborted, errored or already flushed boundaries should not be flushed again. This is a bug in React.");
      }
    }
    function Z(a, b, c) {
      var d = c.boundary;
      if (null === d) return Y(a, b, c);
      d.parentFlushed = true;
      if (d.forceClientRender) return a.responseState.generateStaticMarkup || (d = d.errorDigest, b.push("<!--$!-->"), b.push("<template"), d && (b.push(' data-dgst="'), d = u(d), b.push(d), b.push('"')), b.push("></template>")), Y(a, b, c), a = a.responseState.generateStaticMarkup ? true : b.push("<!--/$-->"), a;
      if (0 < d.pendingTasks) {
        d.rootSegmentID = a.nextSegmentId++;
        0 < d.completedSegments.length && a.partialBoundaries.push(d);
        var f = a.responseState;
        var e = f.nextSuspenseID++;
        f = f.boundaryPrefix + e.toString(16);
        d = d.id = f;
        Aa(b, a.responseState, d);
        Y(a, b, c);
        return b.push("<!--/$-->");
      }
      if (d.byteSize > a.progressiveChunkSize) return d.rootSegmentID = a.nextSegmentId++, a.completedBoundaries.push(d), Aa(b, a.responseState, d.id), Y(a, b, c), b.push("<!--/$-->");
      a.responseState.generateStaticMarkup || b.push("<!--$-->");
      c = d.completedSegments;
      if (1 !== c.length) throw Error("A previously unvisited boundary must have exactly one root segment. This is a bug in React.");
      Z(a, b, c[0]);
      a = a.responseState.generateStaticMarkup ? true : b.push("<!--/$-->");
      return a;
    }
    function Pb(a, b, c) {
      Ba(b, a.responseState, c.formatContext, c.id);
      Z(a, b, c);
      return Ca(b, c.formatContext);
    }
    function Qb(a, b, c) {
      for (var d = c.completedSegments, f = 0; f < d.length; f++) Rb(a, b, c, d[f]);
      d.length = 0;
      a = a.responseState;
      d = c.id;
      c = c.rootSegmentID;
      b.push(a.startInlineScript);
      a.sentCompleteBoundaryFunction ? b.push('$RC("') : (a.sentCompleteBoundaryFunction = true, b.push('function $RC(a,b){a=document.getElementById(a);b=document.getElementById(b);b.parentNode.removeChild(b);if(a){a=a.previousSibling;var f=a.parentNode,c=a.nextSibling,e=0;do{if(c&&8===c.nodeType){var d=c.data;if("/$"===d)if(0===e)break;else e--;else"$"!==d&&"$?"!==d&&"$!"!==d||e++}d=c.nextSibling;f.removeChild(c);c=d}while(c);for(;b.firstChild;)f.insertBefore(b.firstChild,c);a.data="$";a._reactRetry&&a._reactRetry()}};$RC("'));
      if (null === d) throw Error("An ID must have been assigned before we can complete the boundary.");
      c = c.toString(16);
      b.push(d);
      b.push('","');
      b.push(a.segmentPrefix);
      b.push(c);
      return b.push('")</script>');
    }
    function Rb(a, b, c, d) {
      if (2 === d.status) return true;
      var f = d.id;
      if (-1 === f) {
        if (-1 === (d.id = c.rootSegmentID)) throw Error("A root segment ID must have been assigned by now. This is a bug in React.");
        return Pb(a, b, d);
      }
      Pb(a, b, d);
      a = a.responseState;
      b.push(a.startInlineScript);
      a.sentCompleteSegmentFunction ? b.push('$RS("') : (a.sentCompleteSegmentFunction = true, b.push('function $RS(a,b){a=document.getElementById(a);b=document.getElementById(b);for(a.parentNode.removeChild(a);a.firstChild;)b.parentNode.insertBefore(a.firstChild,b);b.parentNode.removeChild(b)};$RS("'));
      b.push(a.segmentPrefix);
      f = f.toString(16);
      b.push(f);
      b.push('","');
      b.push(a.placeholderPrefix);
      b.push(f);
      return b.push('")</script>');
    }
    function Ob(a, b) {
      try {
        var c = a.completedRootSegment;
        if (null !== c && 0 === a.pendingRootTasks) {
          Z(a, b, c);
          a.completedRootSegment = null;
          var d = a.responseState.bootstrapChunks;
          for (c = 0; c < d.length - 1; c++) b.push(d[c]);
          c < d.length && b.push(d[c]);
        }
        var f = a.clientRenderedBoundaries, e;
        for (e = 0; e < f.length; e++) {
          var g = f[e];
          d = b;
          var h = a.responseState, k = g.id, m = g.errorDigest, l = g.errorMessage, p = g.errorComponentStack;
          d.push(h.startInlineScript);
          h.sentClientRenderFunction ? d.push('$RX("') : (h.sentClientRenderFunction = true, d.push('function $RX(b,c,d,e){var a=document.getElementById(b);a&&(b=a.previousSibling,b.data="$!",a=a.dataset,c&&(a.dgst=c),d&&(a.msg=d),e&&(a.stck=e),b._reactRetry&&b._reactRetry())};$RX("'));
          if (null === k) throw Error("An ID must have been assigned before we can complete the boundary.");
          d.push(k);
          d.push('"');
          if (m || l || p) {
            d.push(",");
            var B = Ea(m || "");
            d.push(B);
          }
          if (l || p) {
            d.push(",");
            var C = Ea(l || "");
            d.push(C);
          }
          if (p) {
            d.push(",");
            var y = Ea(p);
            d.push(y);
          }
          if (!d.push(")</script>")) {
            a.destination = null;
            e++;
            f.splice(0, e);
            return;
          }
        }
        f.splice(0, e);
        var aa = a.completedBoundaries;
        for (e = 0; e < aa.length; e++) if (!Qb(a, b, aa[e])) {
          a.destination = null;
          e++;
          aa.splice(0, e);
          return;
        }
        aa.splice(0, e);
        var ba = a.partialBoundaries;
        for (e = 0; e < ba.length; e++) {
          var pb = ba[e];
          a: {
            f = a;
            g = b;
            var ca = pb.completedSegments;
            for (h = 0; h < ca.length; h++) if (!Rb(f, g, pb, ca[h])) {
              h++;
              ca.splice(0, h);
              var qb = false;
              break a;
            }
            ca.splice(0, h);
            qb = true;
          }
          if (!qb) {
            a.destination = null;
            e++;
            ba.splice(0, e);
            return;
          }
        }
        ba.splice(0, e);
        var da = a.completedBoundaries;
        for (e = 0; e < da.length; e++) if (!Qb(a, b, da[e])) {
          a.destination = null;
          e++;
          da.splice(0, e);
          return;
        }
        da.splice(0, e);
      } finally {
        0 === a.allPendingTasks && 0 === a.pingedTasks.length && 0 === a.clientRenderedBoundaries.length && 0 === a.completedBoundaries.length && b.push(null);
      }
    }
    function Sb(a, b) {
      if (1 === a.status) a.status = 2, b.destroy(a.fatalError);
      else if (2 !== a.status && null === a.destination) {
        a.destination = b;
        try {
          Ob(a, b);
        } catch (c) {
          U(a, c), V(a, c);
        }
      }
    }
    function Tb(a, b) {
      try {
        var c = a.abortableTasks;
        c.forEach(function(c2) {
          return Nb(c2, a, b);
        });
        c.clear();
        null !== a.destination && Ob(a, a.destination);
      } catch (d) {
        U(a, d), V(a, d);
      }
    }
    function Ub() {
    }
    function Vb(a, b, c, d) {
      var f = false, e = null, g = "", h = false;
      a = Cb(a, Fa(c, b ? b.identifierPrefix : void 0), Ga(), Infinity, Ub, void 0, function() {
        h = true;
      }, void 0, void 0);
      Eb(a);
      Tb(a, d);
      Sb(a, { push: function(a2) {
        null !== a2 && (g += a2);
        return true;
      }, destroy: function(a2) {
        f = true;
        e = a2;
      } });
      if (f) throw e;
      if (!h) throw Error("A component suspended while responding to synchronous input. This will cause the UI to be replaced with a loading indicator. To fix, updates that suspend should be wrapped with startTransition.");
      return g;
    }
    function Wb(a, b) {
      a.prototype = Object.create(b.prototype);
      a.prototype.constructor = a;
      a.__proto__ = b;
    }
    var Xb = (function(a) {
      function b() {
        var b2 = a.call(this, {}) || this;
        b2.request = null;
        b2.startedFlowing = false;
        return b2;
      }
      Wb(b, a);
      var c = b.prototype;
      c._destroy = function(a2, b2) {
        Tb(this.request);
        b2(a2);
      };
      c._read = function() {
        this.startedFlowing && Sb(this.request, this);
      };
      return b;
    })(fa.Readable);
    function Yb() {
    }
    function Zb(a, b) {
      var c = new Xb(), d = Cb(a, Fa(false, b ? b.identifierPrefix : void 0), Ga(), Infinity, Yb, function() {
        c.startedFlowing = true;
        Sb(d, c);
      }, void 0, void 0);
      c.request = d;
      Eb(d);
      return c;
    }
    exports2.renderToNodeStream = function(a, b) {
      return Zb(a, b);
    };
    exports2.renderToStaticMarkup = function(a, b) {
      return Vb(a, b, true, 'The server used "renderToStaticMarkup" which does not support Suspense. If you intended to have the server wait for the suspended component please switch to "renderToPipeableStream" which supports Suspense on the server');
    };
    exports2.renderToStaticNodeStream = function(a, b) {
      return Zb(a, b);
    };
    exports2.renderToString = function(a, b) {
      return Vb(a, b, false, 'The server used "renderToString" which does not support Suspense. If you intended for this Suspense boundary to render the fallback content on the server consider throwing an Error somewhere within the Suspense boundary. If you intended to have the server wait for the suspended component please switch to "renderToPipeableStream" which supports Suspense on the server');
    };
    exports2.version = "18.3.1";
  }
});

// node_modules/react-dom/cjs/react-dom-server.node.production.min.js
var require_react_dom_server_node_production_min = __commonJS({
  "node_modules/react-dom/cjs/react-dom-server.node.production.min.js"(exports2) {
    "use strict";
    var aa = require("util");
    var ba = require_react();
    var k = null;
    var l = 0;
    var q = true;
    function r(a, b) {
      if ("string" === typeof b) {
        if (0 !== b.length) if (2048 < 3 * b.length) 0 < l && (t(a, k.subarray(0, l)), k = new Uint8Array(2048), l = 0), t(a, u.encode(b));
        else {
          var c = k;
          0 < l && (c = k.subarray(l));
          c = u.encodeInto(b, c);
          var d = c.read;
          l += c.written;
          d < b.length && (t(a, k), k = new Uint8Array(2048), l = u.encodeInto(b.slice(d), k).written);
          2048 === l && (t(a, k), k = new Uint8Array(2048), l = 0);
        }
      } else 0 !== b.byteLength && (2048 < b.byteLength ? (0 < l && (t(a, k.subarray(0, l)), k = new Uint8Array(2048), l = 0), t(a, b)) : (c = k.length - l, c < b.byteLength && (0 === c ? t(
        a,
        k
      ) : (k.set(b.subarray(0, c), l), l += c, t(a, k), b = b.subarray(c)), k = new Uint8Array(2048), l = 0), k.set(b, l), l += b.byteLength, 2048 === l && (t(a, k), k = new Uint8Array(2048), l = 0)));
    }
    function t(a, b) {
      a = a.write(b);
      q = q && a;
    }
    function w(a, b) {
      r(a, b);
      return q;
    }
    function ca(a) {
      k && 0 < l && a.write(k.subarray(0, l));
      k = null;
      l = 0;
      q = true;
    }
    var u = new aa.TextEncoder();
    function x(a) {
      return u.encode(a);
    }
    var y = Object.prototype.hasOwnProperty;
    var da = /^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/;
    var ea = {};
    var fa = {};
    function ha(a) {
      if (y.call(fa, a)) return true;
      if (y.call(ea, a)) return false;
      if (da.test(a)) return fa[a] = true;
      ea[a] = true;
      return false;
    }
    function z(a, b, c, d, f, e, g) {
      this.acceptsBooleans = 2 === b || 3 === b || 4 === b;
      this.attributeName = d;
      this.attributeNamespace = f;
      this.mustUseProperty = c;
      this.propertyName = a;
      this.type = b;
      this.sanitizeURL = e;
      this.removeEmptyString = g;
    }
    var A = {};
    "children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style".split(" ").forEach(function(a) {
      A[a] = new z(a, 0, false, a, null, false, false);
    });
    [["acceptCharset", "accept-charset"], ["className", "class"], ["htmlFor", "for"], ["httpEquiv", "http-equiv"]].forEach(function(a) {
      var b = a[0];
      A[b] = new z(b, 1, false, a[1], null, false, false);
    });
    ["contentEditable", "draggable", "spellCheck", "value"].forEach(function(a) {
      A[a] = new z(a, 2, false, a.toLowerCase(), null, false, false);
    });
    ["autoReverse", "externalResourcesRequired", "focusable", "preserveAlpha"].forEach(function(a) {
      A[a] = new z(a, 2, false, a, null, false, false);
    });
    "allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope".split(" ").forEach(function(a) {
      A[a] = new z(a, 3, false, a.toLowerCase(), null, false, false);
    });
    ["checked", "multiple", "muted", "selected"].forEach(function(a) {
      A[a] = new z(a, 3, true, a, null, false, false);
    });
    ["capture", "download"].forEach(function(a) {
      A[a] = new z(a, 4, false, a, null, false, false);
    });
    ["cols", "rows", "size", "span"].forEach(function(a) {
      A[a] = new z(a, 6, false, a, null, false, false);
    });
    ["rowSpan", "start"].forEach(function(a) {
      A[a] = new z(a, 5, false, a.toLowerCase(), null, false, false);
    });
    var ia = /[\-:]([a-z])/g;
    function ja(a) {
      return a[1].toUpperCase();
    }
    "accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height".split(" ").forEach(function(a) {
      var b = a.replace(
        ia,
        ja
      );
      A[b] = new z(b, 1, false, a, null, false, false);
    });
    "xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function(a) {
      var b = a.replace(ia, ja);
      A[b] = new z(b, 1, false, a, "http://www.w3.org/1999/xlink", false, false);
    });
    ["xml:base", "xml:lang", "xml:space"].forEach(function(a) {
      var b = a.replace(ia, ja);
      A[b] = new z(b, 1, false, a, "http://www.w3.org/XML/1998/namespace", false, false);
    });
    ["tabIndex", "crossOrigin"].forEach(function(a) {
      A[a] = new z(a, 1, false, a.toLowerCase(), null, false, false);
    });
    A.xlinkHref = new z("xlinkHref", 1, false, "xlink:href", "http://www.w3.org/1999/xlink", true, false);
    ["src", "href", "action", "formAction"].forEach(function(a) {
      A[a] = new z(a, 1, false, a.toLowerCase(), null, true, true);
    });
    var B = {
      animationIterationCount: true,
      aspectRatio: true,
      borderImageOutset: true,
      borderImageSlice: true,
      borderImageWidth: true,
      boxFlex: true,
      boxFlexGroup: true,
      boxOrdinalGroup: true,
      columnCount: true,
      columns: true,
      flex: true,
      flexGrow: true,
      flexPositive: true,
      flexShrink: true,
      flexNegative: true,
      flexOrder: true,
      gridArea: true,
      gridRow: true,
      gridRowEnd: true,
      gridRowSpan: true,
      gridRowStart: true,
      gridColumn: true,
      gridColumnEnd: true,
      gridColumnSpan: true,
      gridColumnStart: true,
      fontWeight: true,
      lineClamp: true,
      lineHeight: true,
      opacity: true,
      order: true,
      orphans: true,
      tabSize: true,
      widows: true,
      zIndex: true,
      zoom: true,
      fillOpacity: true,
      floodOpacity: true,
      stopOpacity: true,
      strokeDasharray: true,
      strokeDashoffset: true,
      strokeMiterlimit: true,
      strokeOpacity: true,
      strokeWidth: true
    };
    var ka = ["Webkit", "ms", "Moz", "O"];
    Object.keys(B).forEach(function(a) {
      ka.forEach(function(b) {
        b = b + a.charAt(0).toUpperCase() + a.substring(1);
        B[b] = B[a];
      });
    });
    var la = /["'&<>]/;
    function F(a) {
      if ("boolean" === typeof a || "number" === typeof a) return "" + a;
      a = "" + a;
      var b = la.exec(a);
      if (b) {
        var c = "", d, f = 0;
        for (d = b.index; d < a.length; d++) {
          switch (a.charCodeAt(d)) {
            case 34:
              b = "&quot;";
              break;
            case 38:
              b = "&amp;";
              break;
            case 39:
              b = "&#x27;";
              break;
            case 60:
              b = "&lt;";
              break;
            case 62:
              b = "&gt;";
              break;
            default:
              continue;
          }
          f !== d && (c += a.substring(f, d));
          f = d + 1;
          c += b;
        }
        a = f !== d ? c + a.substring(f, d) : c;
      }
      return a;
    }
    var ma = /([A-Z])/g;
    var pa = /^ms-/;
    var qa = Array.isArray;
    var ra = x("<script>");
    var sa = x("</script>");
    var ta = x('<script src="');
    var ua = x('<script type="module" src="');
    var va = x('" async=""></script>');
    var wa = /(<\/|<)(s)(cript)/gi;
    function xa(a, b, c, d) {
      return "" + b + ("s" === c ? "\\u0073" : "\\u0053") + d;
    }
    function G(a, b) {
      return { insertionMode: a, selectedValue: b };
    }
    function ya(a, b, c) {
      switch (b) {
        case "select":
          return G(1, null != c.value ? c.value : c.defaultValue);
        case "svg":
          return G(2, null);
        case "math":
          return G(3, null);
        case "foreignObject":
          return G(1, null);
        case "table":
          return G(4, null);
        case "thead":
        case "tbody":
        case "tfoot":
          return G(5, null);
        case "colgroup":
          return G(7, null);
        case "tr":
          return G(6, null);
      }
      return 4 <= a.insertionMode || 0 === a.insertionMode ? G(1, null) : a;
    }
    var za = x("<!-- -->");
    function Aa(a, b, c, d) {
      if ("" === b) return d;
      d && a.push(za);
      a.push(F(b));
      return true;
    }
    var Ba = /* @__PURE__ */ new Map();
    var Ca = x(' style="');
    var Da = x(":");
    var Ea = x(";");
    function Fa(a, b, c) {
      if ("object" !== typeof c) throw Error("The `style` prop expects a mapping from style properties to values, not a string. For example, style={{marginRight: spacing + 'em'}} when using JSX.");
      b = true;
      for (var d in c) if (y.call(c, d)) {
        var f = c[d];
        if (null != f && "boolean" !== typeof f && "" !== f) {
          if (0 === d.indexOf("--")) {
            var e = F(d);
            f = F(("" + f).trim());
          } else {
            e = d;
            var g = Ba.get(e);
            void 0 !== g ? e = g : (g = x(F(e.replace(ma, "-$1").toLowerCase().replace(pa, "-ms-"))), Ba.set(e, g), e = g);
            f = "number" === typeof f ? 0 === f || y.call(
              B,
              d
            ) ? "" + f : f + "px" : F(("" + f).trim());
          }
          b ? (b = false, a.push(Ca, e, Da, f)) : a.push(Ea, e, Da, f);
        }
      }
      b || a.push(H);
    }
    var I = x(" ");
    var J = x('="');
    var H = x('"');
    var Ga = x('=""');
    function K(a, b, c, d) {
      switch (c) {
        case "style":
          Fa(a, b, d);
          return;
        case "defaultValue":
        case "defaultChecked":
        case "innerHTML":
        case "suppressContentEditableWarning":
        case "suppressHydrationWarning":
          return;
      }
      if (!(2 < c.length) || "o" !== c[0] && "O" !== c[0] || "n" !== c[1] && "N" !== c[1]) {
        if (b = A.hasOwnProperty(c) ? A[c] : null, null !== b) {
          switch (typeof d) {
            case "function":
            case "symbol":
              return;
            case "boolean":
              if (!b.acceptsBooleans) return;
          }
          c = b.attributeName;
          switch (b.type) {
            case 3:
              d && a.push(I, c, Ga);
              break;
            case 4:
              true === d ? a.push(I, c, Ga) : false !== d && a.push(I, c, J, F(d), H);
              break;
            case 5:
              isNaN(d) || a.push(I, c, J, F(d), H);
              break;
            case 6:
              !isNaN(d) && 1 <= d && a.push(I, c, J, F(d), H);
              break;
            default:
              b.sanitizeURL && (d = "" + d), a.push(I, c, J, F(d), H);
          }
        } else if (ha(c)) {
          switch (typeof d) {
            case "function":
            case "symbol":
              return;
            case "boolean":
              if (b = c.toLowerCase().slice(0, 5), "data-" !== b && "aria-" !== b) return;
          }
          a.push(I, c, J, F(d), H);
        }
      }
    }
    var L = x(">");
    var Ha = x("/>");
    function M(a, b, c) {
      if (null != b) {
        if (null != c) throw Error("Can only set one of `children` or `props.dangerouslySetInnerHTML`.");
        if ("object" !== typeof b || !("__html" in b)) throw Error("`props.dangerouslySetInnerHTML` must be in the form `{__html: ...}`. Please visit https://reactjs.org/link/dangerously-set-inner-html for more information.");
        b = b.__html;
        null !== b && void 0 !== b && a.push("" + b);
      }
    }
    function Ia(a) {
      var b = "";
      ba.Children.forEach(a, function(a2) {
        null != a2 && (b += a2);
      });
      return b;
    }
    var Ja = x(' selected=""');
    function Ka(a, b, c, d) {
      a.push(N(c));
      var f = c = null, e;
      for (e in b) if (y.call(b, e)) {
        var g = b[e];
        if (null != g) switch (e) {
          case "children":
            c = g;
            break;
          case "dangerouslySetInnerHTML":
            f = g;
            break;
          default:
            K(a, d, e, g);
        }
      }
      a.push(L);
      M(a, f, c);
      return "string" === typeof c ? (a.push(F(c)), null) : c;
    }
    var La = x("\n");
    var Ma = /^[a-zA-Z][a-zA-Z:_\.\-\d]*$/;
    var Na = /* @__PURE__ */ new Map();
    function N(a) {
      var b = Na.get(a);
      if (void 0 === b) {
        if (!Ma.test(a)) throw Error("Invalid tag: " + a);
        b = x("<" + a);
        Na.set(a, b);
      }
      return b;
    }
    var Oa = x("<!DOCTYPE html>");
    function Pa(a, b, c, d, f) {
      switch (b) {
        case "select":
          a.push(N("select"));
          var e = null, g = null;
          for (p in c) if (y.call(c, p)) {
            var h = c[p];
            if (null != h) switch (p) {
              case "children":
                e = h;
                break;
              case "dangerouslySetInnerHTML":
                g = h;
                break;
              case "defaultValue":
              case "value":
                break;
              default:
                K(a, d, p, h);
            }
          }
          a.push(L);
          M(a, g, e);
          return e;
        case "option":
          g = f.selectedValue;
          a.push(N("option"));
          var m = h = null, n = null;
          var p = null;
          for (e in c) if (y.call(c, e)) {
            var v = c[e];
            if (null != v) switch (e) {
              case "children":
                h = v;
                break;
              case "selected":
                n = v;
                break;
              case "dangerouslySetInnerHTML":
                p = v;
                break;
              case "value":
                m = v;
              default:
                K(a, d, e, v);
            }
          }
          if (null != g) if (c = null !== m ? "" + m : Ia(h), qa(g)) for (d = 0; d < g.length; d++) {
            if ("" + g[d] === c) {
              a.push(Ja);
              break;
            }
          }
          else "" + g === c && a.push(Ja);
          else n && a.push(Ja);
          a.push(L);
          M(a, p, h);
          return h;
        case "textarea":
          a.push(N("textarea"));
          p = g = e = null;
          for (h in c) if (y.call(c, h) && (m = c[h], null != m)) switch (h) {
            case "children":
              p = m;
              break;
            case "value":
              e = m;
              break;
            case "defaultValue":
              g = m;
              break;
            case "dangerouslySetInnerHTML":
              throw Error("`dangerouslySetInnerHTML` does not make sense on <textarea>.");
            default:
              K(a, d, h, m);
          }
          null === e && null !== g && (e = g);
          a.push(L);
          if (null != p) {
            if (null != e) throw Error("If you supply `defaultValue` on a <textarea>, do not pass children.");
            if (qa(p) && 1 < p.length) throw Error("<textarea> can only have at most one child.");
            e = "" + p;
          }
          "string" === typeof e && "\n" === e[0] && a.push(La);
          null !== e && a.push(F("" + e));
          return null;
        case "input":
          a.push(N("input"));
          m = p = h = e = null;
          for (g in c) if (y.call(c, g) && (n = c[g], null != n)) switch (g) {
            case "children":
            case "dangerouslySetInnerHTML":
              throw Error("input is a self-closing tag and must neither have `children` nor use `dangerouslySetInnerHTML`.");
            case "defaultChecked":
              m = n;
              break;
            case "defaultValue":
              h = n;
              break;
            case "checked":
              p = n;
              break;
            case "value":
              e = n;
              break;
            default:
              K(a, d, g, n);
          }
          null !== p ? K(a, d, "checked", p) : null !== m && K(a, d, "checked", m);
          null !== e ? K(a, d, "value", e) : null !== h && K(a, d, "value", h);
          a.push(Ha);
          return null;
        case "menuitem":
          a.push(N("menuitem"));
          for (var C in c) if (y.call(c, C) && (e = c[C], null != e)) switch (C) {
            case "children":
            case "dangerouslySetInnerHTML":
              throw Error("menuitems cannot have `children` nor `dangerouslySetInnerHTML`.");
            default:
              K(a, d, C, e);
          }
          a.push(L);
          return null;
        case "title":
          a.push(N("title"));
          e = null;
          for (v in c) if (y.call(c, v) && (g = c[v], null != g)) switch (v) {
            case "children":
              e = g;
              break;
            case "dangerouslySetInnerHTML":
              throw Error("`dangerouslySetInnerHTML` does not make sense on <title>.");
            default:
              K(a, d, v, g);
          }
          a.push(L);
          return e;
        case "listing":
        case "pre":
          a.push(N(b));
          g = e = null;
          for (m in c) if (y.call(c, m) && (h = c[m], null != h)) switch (m) {
            case "children":
              e = h;
              break;
            case "dangerouslySetInnerHTML":
              g = h;
              break;
            default:
              K(a, d, m, h);
          }
          a.push(L);
          if (null != g) {
            if (null != e) throw Error("Can only set one of `children` or `props.dangerouslySetInnerHTML`.");
            if ("object" !== typeof g || !("__html" in g)) throw Error("`props.dangerouslySetInnerHTML` must be in the form `{__html: ...}`. Please visit https://reactjs.org/link/dangerously-set-inner-html for more information.");
            c = g.__html;
            null !== c && void 0 !== c && ("string" === typeof c && 0 < c.length && "\n" === c[0] ? a.push(La, c) : a.push("" + c));
          }
          "string" === typeof e && "\n" === e[0] && a.push(La);
          return e;
        case "area":
        case "base":
        case "br":
        case "col":
        case "embed":
        case "hr":
        case "img":
        case "keygen":
        case "link":
        case "meta":
        case "param":
        case "source":
        case "track":
        case "wbr":
          a.push(N(b));
          for (var D in c) if (y.call(c, D) && (e = c[D], null != e)) switch (D) {
            case "children":
            case "dangerouslySetInnerHTML":
              throw Error(b + " is a self-closing tag and must neither have `children` nor use `dangerouslySetInnerHTML`.");
            default:
              K(a, d, D, e);
          }
          a.push(Ha);
          return null;
        case "annotation-xml":
        case "color-profile":
        case "font-face":
        case "font-face-src":
        case "font-face-uri":
        case "font-face-format":
        case "font-face-name":
        case "missing-glyph":
          return Ka(a, c, b, d);
        case "html":
          return 0 === f.insertionMode && a.push(Oa), Ka(
            a,
            c,
            b,
            d
          );
        default:
          if (-1 === b.indexOf("-") && "string" !== typeof c.is) return Ka(a, c, b, d);
          a.push(N(b));
          g = e = null;
          for (n in c) if (y.call(c, n) && (h = c[n], null != h)) switch (n) {
            case "children":
              e = h;
              break;
            case "dangerouslySetInnerHTML":
              g = h;
              break;
            case "style":
              Fa(a, d, h);
              break;
            case "suppressContentEditableWarning":
            case "suppressHydrationWarning":
              break;
            default:
              ha(n) && "function" !== typeof h && "symbol" !== typeof h && a.push(I, n, J, F(h), H);
          }
          a.push(L);
          M(a, g, e);
          return e;
      }
    }
    var Qa = x("</");
    var Ra = x(">");
    var Sa = x('<template id="');
    var Ta = x('"></template>');
    var Ua = x("<!--$-->");
    var Va = x('<!--$?--><template id="');
    var Wa = x('"></template>');
    var Xa = x("<!--$!-->");
    var Ya = x("<!--/$-->");
    var Za = x("<template");
    var $a = x('"');
    var ab = x(' data-dgst="');
    x(' data-msg="');
    x(' data-stck="');
    var bb = x("></template>");
    function cb(a, b, c) {
      r(a, Va);
      if (null === c) throw Error("An ID must have been assigned before we can complete the boundary.");
      r(a, c);
      return w(a, Wa);
    }
    var db = x('<div hidden id="');
    var eb = x('">');
    var fb = x("</div>");
    var gb = x('<svg aria-hidden="true" style="display:none" id="');
    var hb = x('">');
    var ib = x("</svg>");
    var jb = x('<math aria-hidden="true" style="display:none" id="');
    var kb = x('">');
    var lb = x("</math>");
    var mb = x('<table hidden id="');
    var nb = x('">');
    var ob = x("</table>");
    var pb = x('<table hidden><tbody id="');
    var qb = x('">');
    var rb = x("</tbody></table>");
    var sb = x('<table hidden><tr id="');
    var tb = x('">');
    var ub = x("</tr></table>");
    var vb = x('<table hidden><colgroup id="');
    var wb = x('">');
    var xb = x("</colgroup></table>");
    function yb(a, b, c, d) {
      switch (c.insertionMode) {
        case 0:
        case 1:
          return r(a, db), r(a, b.segmentPrefix), r(a, d.toString(16)), w(a, eb);
        case 2:
          return r(a, gb), r(a, b.segmentPrefix), r(a, d.toString(16)), w(a, hb);
        case 3:
          return r(a, jb), r(a, b.segmentPrefix), r(a, d.toString(16)), w(a, kb);
        case 4:
          return r(a, mb), r(a, b.segmentPrefix), r(a, d.toString(16)), w(a, nb);
        case 5:
          return r(a, pb), r(a, b.segmentPrefix), r(a, d.toString(16)), w(a, qb);
        case 6:
          return r(a, sb), r(a, b.segmentPrefix), r(a, d.toString(16)), w(a, tb);
        case 7:
          return r(a, vb), r(
            a,
            b.segmentPrefix
          ), r(a, d.toString(16)), w(a, wb);
        default:
          throw Error("Unknown insertion mode. This is a bug in React.");
      }
    }
    function zb(a, b) {
      switch (b.insertionMode) {
        case 0:
        case 1:
          return w(a, fb);
        case 2:
          return w(a, ib);
        case 3:
          return w(a, lb);
        case 4:
          return w(a, ob);
        case 5:
          return w(a, rb);
        case 6:
          return w(a, ub);
        case 7:
          return w(a, xb);
        default:
          throw Error("Unknown insertion mode. This is a bug in React.");
      }
    }
    var Ab = x('function $RS(a,b){a=document.getElementById(a);b=document.getElementById(b);for(a.parentNode.removeChild(a);a.firstChild;)b.parentNode.insertBefore(a.firstChild,b);b.parentNode.removeChild(b)};$RS("');
    var Bb = x('$RS("');
    var Cb = x('","');
    var Db = x('")</script>');
    var Fb = x('function $RC(a,b){a=document.getElementById(a);b=document.getElementById(b);b.parentNode.removeChild(b);if(a){a=a.previousSibling;var f=a.parentNode,c=a.nextSibling,e=0;do{if(c&&8===c.nodeType){var d=c.data;if("/$"===d)if(0===e)break;else e--;else"$"!==d&&"$?"!==d&&"$!"!==d||e++}d=c.nextSibling;f.removeChild(c);c=d}while(c);for(;b.firstChild;)f.insertBefore(b.firstChild,c);a.data="$";a._reactRetry&&a._reactRetry()}};$RC("');
    var Gb = x('$RC("');
    var Hb = x('","');
    var Ib = x('")</script>');
    var Jb = x('function $RX(b,c,d,e){var a=document.getElementById(b);a&&(b=a.previousSibling,b.data="$!",a=a.dataset,c&&(a.dgst=c),d&&(a.msg=d),e&&(a.stck=e),b._reactRetry&&b._reactRetry())};$RX("');
    var Kb = x('$RX("');
    var Lb = x('"');
    var Mb = x(")</script>");
    var Nb = x(",");
    var Ob = /[<\u2028\u2029]/g;
    function Pb(a) {
      return JSON.stringify(a).replace(Ob, function(a2) {
        switch (a2) {
          case "<":
            return "\\u003c";
          case "\u2028":
            return "\\u2028";
          case "\u2029":
            return "\\u2029";
          default:
            throw Error("escapeJSStringsForInstructionScripts encountered a match it does not know how to replace. this means the match regex and the replacement characters are no longer in sync. This is a bug in React");
        }
      });
    }
    var O = Object.assign;
    var Qb = Symbol.for("react.element");
    var Rb = Symbol.for("react.portal");
    var Sb = Symbol.for("react.fragment");
    var Tb = Symbol.for("react.strict_mode");
    var Ub = Symbol.for("react.profiler");
    var Vb = Symbol.for("react.provider");
    var Wb = Symbol.for("react.context");
    var Xb = Symbol.for("react.forward_ref");
    var Yb = Symbol.for("react.suspense");
    var Zb = Symbol.for("react.suspense_list");
    var $b = Symbol.for("react.memo");
    var ac = Symbol.for("react.lazy");
    var bc = Symbol.for("react.scope");
    var cc = Symbol.for("react.debug_trace_mode");
    var dc = Symbol.for("react.legacy_hidden");
    var ec = Symbol.for("react.default_value");
    var fc = Symbol.iterator;
    function gc(a) {
      if (null == a) return null;
      if ("function" === typeof a) return a.displayName || a.name || null;
      if ("string" === typeof a) return a;
      switch (a) {
        case Sb:
          return "Fragment";
        case Rb:
          return "Portal";
        case Ub:
          return "Profiler";
        case Tb:
          return "StrictMode";
        case Yb:
          return "Suspense";
        case Zb:
          return "SuspenseList";
      }
      if ("object" === typeof a) switch (a.$$typeof) {
        case Wb:
          return (a.displayName || "Context") + ".Consumer";
        case Vb:
          return (a._context.displayName || "Context") + ".Provider";
        case Xb:
          var b = a.render;
          a = a.displayName;
          a || (a = b.displayName || b.name || "", a = "" !== a ? "ForwardRef(" + a + ")" : "ForwardRef");
          return a;
        case $b:
          return b = a.displayName || null, null !== b ? b : gc(a.type) || "Memo";
        case ac:
          b = a._payload;
          a = a._init;
          try {
            return gc(a(b));
          } catch (c) {
          }
      }
      return null;
    }
    var hc = {};
    function ic(a, b) {
      a = a.contextTypes;
      if (!a) return hc;
      var c = {}, d;
      for (d in a) c[d] = b[d];
      return c;
    }
    var P = null;
    function Q(a, b) {
      if (a !== b) {
        a.context._currentValue = a.parentValue;
        a = a.parent;
        var c = b.parent;
        if (null === a) {
          if (null !== c) throw Error("The stacks must reach the root at the same time. This is a bug in React.");
        } else {
          if (null === c) throw Error("The stacks must reach the root at the same time. This is a bug in React.");
          Q(a, c);
        }
        b.context._currentValue = b.value;
      }
    }
    function jc(a) {
      a.context._currentValue = a.parentValue;
      a = a.parent;
      null !== a && jc(a);
    }
    function kc(a) {
      var b = a.parent;
      null !== b && kc(b);
      a.context._currentValue = a.value;
    }
    function lc(a, b) {
      a.context._currentValue = a.parentValue;
      a = a.parent;
      if (null === a) throw Error("The depth must equal at least at zero before reaching the root. This is a bug in React.");
      a.depth === b.depth ? Q(a, b) : lc(a, b);
    }
    function mc(a, b) {
      var c = b.parent;
      if (null === c) throw Error("The depth must equal at least at zero before reaching the root. This is a bug in React.");
      a.depth === c.depth ? Q(a, c) : mc(a, c);
      b.context._currentValue = b.value;
    }
    function nc(a) {
      var b = P;
      b !== a && (null === b ? kc(a) : null === a ? jc(b) : b.depth === a.depth ? Q(b, a) : b.depth > a.depth ? lc(b, a) : mc(b, a), P = a);
    }
    var oc = { isMounted: function() {
      return false;
    }, enqueueSetState: function(a, b) {
      a = a._reactInternals;
      null !== a.queue && a.queue.push(b);
    }, enqueueReplaceState: function(a, b) {
      a = a._reactInternals;
      a.replace = true;
      a.queue = [b];
    }, enqueueForceUpdate: function() {
    } };
    function pc(a, b, c, d) {
      var f = void 0 !== a.state ? a.state : null;
      a.updater = oc;
      a.props = c;
      a.state = f;
      var e = { queue: [], replace: false };
      a._reactInternals = e;
      var g = b.contextType;
      a.context = "object" === typeof g && null !== g ? g._currentValue : d;
      g = b.getDerivedStateFromProps;
      "function" === typeof g && (g = g(c, f), f = null === g || void 0 === g ? f : O({}, f, g), a.state = f);
      if ("function" !== typeof b.getDerivedStateFromProps && "function" !== typeof a.getSnapshotBeforeUpdate && ("function" === typeof a.UNSAFE_componentWillMount || "function" === typeof a.componentWillMount)) if (b = a.state, "function" === typeof a.componentWillMount && a.componentWillMount(), "function" === typeof a.UNSAFE_componentWillMount && a.UNSAFE_componentWillMount(), b !== a.state && oc.enqueueReplaceState(a, a.state, null), null !== e.queue && 0 < e.queue.length) if (b = e.queue, g = e.replace, e.queue = null, e.replace = false, g && 1 === b.length) a.state = b[0];
      else {
        e = g ? b[0] : a.state;
        f = true;
        for (g = g ? 1 : 0; g < b.length; g++) {
          var h = b[g];
          h = "function" === typeof h ? h.call(a, e, c, d) : h;
          null != h && (f ? (f = false, e = O({}, e, h)) : O(e, h));
        }
        a.state = e;
      }
      else e.queue = null;
    }
    var qc = { id: 1, overflow: "" };
    function rc(a, b, c) {
      var d = a.id;
      a = a.overflow;
      var f = 32 - sc(d) - 1;
      d &= ~(1 << f);
      c += 1;
      var e = 32 - sc(b) + f;
      if (30 < e) {
        var g = f - f % 5;
        e = (d & (1 << g) - 1).toString(32);
        d >>= g;
        f -= g;
        return { id: 1 << 32 - sc(b) + f | c << f | d, overflow: e + a };
      }
      return { id: 1 << e | c << f | d, overflow: a };
    }
    var sc = Math.clz32 ? Math.clz32 : tc;
    var uc = Math.log;
    var vc = Math.LN2;
    function tc(a) {
      a >>>= 0;
      return 0 === a ? 32 : 31 - (uc(a) / vc | 0) | 0;
    }
    function wc(a, b) {
      return a === b && (0 !== a || 1 / a === 1 / b) || a !== a && b !== b;
    }
    var xc = "function" === typeof Object.is ? Object.is : wc;
    var R = null;
    var yc = null;
    var zc = null;
    var S = null;
    var T = false;
    var Ac = false;
    var U = 0;
    var V = null;
    var Bc = 0;
    function W() {
      if (null === R) throw Error("Invalid hook call. Hooks can only be called inside of the body of a function component. This could happen for one of the following reasons:\n1. You might have mismatching versions of React and the renderer (such as React DOM)\n2. You might be breaking the Rules of Hooks\n3. You might have more than one copy of React in the same app\nSee https://reactjs.org/link/invalid-hook-call for tips about how to debug and fix this problem.");
      return R;
    }
    function Cc() {
      if (0 < Bc) throw Error("Rendered more hooks than during the previous render");
      return { memoizedState: null, queue: null, next: null };
    }
    function Dc() {
      null === S ? null === zc ? (T = false, zc = S = Cc()) : (T = true, S = zc) : null === S.next ? (T = false, S = S.next = Cc()) : (T = true, S = S.next);
      return S;
    }
    function Ec() {
      yc = R = null;
      Ac = false;
      zc = null;
      Bc = 0;
      S = V = null;
    }
    function Fc(a, b) {
      return "function" === typeof b ? b(a) : b;
    }
    function Gc(a, b, c) {
      R = W();
      S = Dc();
      if (T) {
        var d = S.queue;
        b = d.dispatch;
        if (null !== V && (c = V.get(d), void 0 !== c)) {
          V.delete(d);
          d = S.memoizedState;
          do
            d = a(d, c.action), c = c.next;
          while (null !== c);
          S.memoizedState = d;
          return [d, b];
        }
        return [S.memoizedState, b];
      }
      a = a === Fc ? "function" === typeof b ? b() : b : void 0 !== c ? c(b) : b;
      S.memoizedState = a;
      a = S.queue = { last: null, dispatch: null };
      a = a.dispatch = Hc.bind(null, R, a);
      return [S.memoizedState, a];
    }
    function Ic(a, b) {
      R = W();
      S = Dc();
      b = void 0 === b ? null : b;
      if (null !== S) {
        var c = S.memoizedState;
        if (null !== c && null !== b) {
          var d = c[1];
          a: if (null === d) d = false;
          else {
            for (var f = 0; f < d.length && f < b.length; f++) if (!xc(b[f], d[f])) {
              d = false;
              break a;
            }
            d = true;
          }
          if (d) return c[0];
        }
      }
      a = a();
      S.memoizedState = [a, b];
      return a;
    }
    function Hc(a, b, c) {
      if (25 <= Bc) throw Error("Too many re-renders. React limits the number of renders to prevent an infinite loop.");
      if (a === R) if (Ac = true, a = { action: c, next: null }, null === V && (V = /* @__PURE__ */ new Map()), c = V.get(b), void 0 === c) V.set(b, a);
      else {
        for (b = c; null !== b.next; ) b = b.next;
        b.next = a;
      }
    }
    function Jc() {
      throw Error("startTransition cannot be called during server rendering.");
    }
    function Kc() {
    }
    var Mc = { readContext: function(a) {
      return a._currentValue;
    }, useContext: function(a) {
      W();
      return a._currentValue;
    }, useMemo: Ic, useReducer: Gc, useRef: function(a) {
      R = W();
      S = Dc();
      var b = S.memoizedState;
      return null === b ? (a = { current: a }, S.memoizedState = a) : b;
    }, useState: function(a) {
      return Gc(Fc, a);
    }, useInsertionEffect: Kc, useLayoutEffect: function() {
    }, useCallback: function(a, b) {
      return Ic(function() {
        return a;
      }, b);
    }, useImperativeHandle: Kc, useEffect: Kc, useDebugValue: Kc, useDeferredValue: function(a) {
      W();
      return a;
    }, useTransition: function() {
      W();
      return [false, Jc];
    }, useId: function() {
      var a = yc.treeContext;
      var b = a.overflow;
      a = a.id;
      a = (a & ~(1 << 32 - sc(a) - 1)).toString(32) + b;
      var c = Lc;
      if (null === c) throw Error("Invalid hook call. Hooks can only be called inside of the body of a function component.");
      b = U++;
      a = ":" + c.idPrefix + "R" + a;
      0 < b && (a += "H" + b.toString(32));
      return a + ":";
    }, useMutableSource: function(a, b) {
      W();
      return b(a._source);
    }, useSyncExternalStore: function(a, b, c) {
      if (void 0 === c) throw Error("Missing getServerSnapshot, which is required for server-rendered content. Will revert to client rendering.");
      return c();
    } };
    var Lc = null;
    var Nc = ba.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
    function Oc(a) {
      console.error(a);
      return null;
    }
    function X() {
    }
    function Pc(a, b) {
      var c = a.pingedTasks;
      c.push(b);
      1 === c.length && setImmediate(function() {
        return Qc(a);
      });
    }
    function Rc(a, b, c, d, f, e, g, h) {
      a.allPendingTasks++;
      null === c ? a.pendingRootTasks++ : c.pendingTasks++;
      var m = { node: b, ping: function() {
        return Pc(a, m);
      }, blockedBoundary: c, blockedSegment: d, abortSet: f, legacyContext: e, context: g, treeContext: h };
      f.add(m);
      return m;
    }
    function Sc(a, b, c, d, f, e) {
      return { status: 0, id: -1, index: b, parentFlushed: false, chunks: [], children: [], formatContext: d, boundary: c, lastPushedText: f, textEmbedded: e };
    }
    function Y(a, b) {
      a = a.onError(b);
      if (null != a && "string" !== typeof a) throw Error('onError returned something with a type other than "string". onError should return a string and may return null or undefined but must not return anything else. It received something of type "' + typeof a + '" instead');
      return a;
    }
    function Tc(a, b) {
      var c = a.onShellError;
      c(b);
      c = a.onFatalError;
      c(b);
      null !== a.destination ? (a.status = 2, a.destination.destroy(b)) : (a.status = 1, a.fatalError = b);
    }
    function Uc(a, b, c, d, f) {
      R = {};
      yc = b;
      U = 0;
      for (a = c(d, f); Ac; ) Ac = false, U = 0, Bc += 1, S = null, a = c(d, f);
      Ec();
      return a;
    }
    function Vc(a, b, c, d) {
      var f = c.render(), e = d.childContextTypes;
      if (null !== e && void 0 !== e) {
        var g = b.legacyContext;
        if ("function" !== typeof c.getChildContext) d = g;
        else {
          c = c.getChildContext();
          for (var h in c) if (!(h in e)) throw Error((gc(d) || "Unknown") + '.getChildContext(): key "' + h + '" is not defined in childContextTypes.');
          d = O({}, g, c);
        }
        b.legacyContext = d;
        Z(a, b, f);
        b.legacyContext = g;
      } else Z(a, b, f);
    }
    function Wc(a, b) {
      if (a && a.defaultProps) {
        b = O({}, b);
        a = a.defaultProps;
        for (var c in a) void 0 === b[c] && (b[c] = a[c]);
        return b;
      }
      return b;
    }
    function Xc(a, b, c, d, f) {
      if ("function" === typeof c) if (c.prototype && c.prototype.isReactComponent) {
        f = ic(c, b.legacyContext);
        var e = c.contextType;
        e = new c(d, "object" === typeof e && null !== e ? e._currentValue : f);
        pc(e, c, d, f);
        Vc(a, b, e, c);
      } else {
        e = ic(c, b.legacyContext);
        f = Uc(a, b, c, d, e);
        var g = 0 !== U;
        if ("object" === typeof f && null !== f && "function" === typeof f.render && void 0 === f.$$typeof) pc(f, c, d, e), Vc(a, b, f, c);
        else if (g) {
          d = b.treeContext;
          b.treeContext = rc(d, 1, 0);
          try {
            Z(a, b, f);
          } finally {
            b.treeContext = d;
          }
        } else Z(a, b, f);
      }
      else if ("string" === typeof c) {
        f = b.blockedSegment;
        e = Pa(f.chunks, c, d, a.responseState, f.formatContext);
        f.lastPushedText = false;
        g = f.formatContext;
        f.formatContext = ya(g, c, d);
        Yc(a, b, e);
        f.formatContext = g;
        switch (c) {
          case "area":
          case "base":
          case "br":
          case "col":
          case "embed":
          case "hr":
          case "img":
          case "input":
          case "keygen":
          case "link":
          case "meta":
          case "param":
          case "source":
          case "track":
          case "wbr":
            break;
          default:
            f.chunks.push(Qa, c, Ra);
        }
        f.lastPushedText = false;
      } else {
        switch (c) {
          case dc:
          case cc:
          case Tb:
          case Ub:
          case Sb:
            Z(a, b, d.children);
            return;
          case Zb:
            Z(
              a,
              b,
              d.children
            );
            return;
          case bc:
            throw Error("ReactDOMServer does not yet support scope components.");
          case Yb:
            a: {
              c = b.blockedBoundary;
              f = b.blockedSegment;
              e = d.fallback;
              d = d.children;
              g = /* @__PURE__ */ new Set();
              var h = { id: null, rootSegmentID: -1, parentFlushed: false, pendingTasks: 0, forceClientRender: false, completedSegments: [], byteSize: 0, fallbackAbortableTasks: g, errorDigest: null }, m = Sc(a, f.chunks.length, h, f.formatContext, false, false);
              f.children.push(m);
              f.lastPushedText = false;
              var n = Sc(a, 0, null, f.formatContext, false, false);
              n.parentFlushed = true;
              b.blockedBoundary = h;
              b.blockedSegment = n;
              try {
                if (Yc(a, b, d), n.lastPushedText && n.textEmbedded && n.chunks.push(za), n.status = 1, Zc(h, n), 0 === h.pendingTasks) break a;
              } catch (p) {
                n.status = 4, h.forceClientRender = true, h.errorDigest = Y(a, p);
              } finally {
                b.blockedBoundary = c, b.blockedSegment = f;
              }
              b = Rc(a, e, c, m, g, b.legacyContext, b.context, b.treeContext);
              a.pingedTasks.push(b);
            }
            return;
        }
        if ("object" === typeof c && null !== c) switch (c.$$typeof) {
          case Xb:
            d = Uc(a, b, c.render, d, f);
            if (0 !== U) {
              c = b.treeContext;
              b.treeContext = rc(c, 1, 0);
              try {
                Z(a, b, d);
              } finally {
                b.treeContext = c;
              }
            } else Z(
              a,
              b,
              d
            );
            return;
          case $b:
            c = c.type;
            d = Wc(c, d);
            Xc(a, b, c, d, f);
            return;
          case Vb:
            f = d.children;
            c = c._context;
            d = d.value;
            e = c._currentValue;
            c._currentValue = d;
            g = P;
            P = d = { parent: g, depth: null === g ? 0 : g.depth + 1, context: c, parentValue: e, value: d };
            b.context = d;
            Z(a, b, f);
            a = P;
            if (null === a) throw Error("Tried to pop a Context at the root of the app. This is a bug in React.");
            d = a.parentValue;
            a.context._currentValue = d === ec ? a.context._defaultValue : d;
            a = P = a.parent;
            b.context = a;
            return;
          case Wb:
            d = d.children;
            d = d(c._currentValue);
            Z(a, b, d);
            return;
          case ac:
            f = c._init;
            c = f(c._payload);
            d = Wc(c, d);
            Xc(a, b, c, d, void 0);
            return;
        }
        throw Error("Element type is invalid: expected a string (for built-in components) or a class/function (for composite components) but got: " + ((null == c ? c : typeof c) + "."));
      }
    }
    function Z(a, b, c) {
      b.node = c;
      if ("object" === typeof c && null !== c) {
        switch (c.$$typeof) {
          case Qb:
            Xc(a, b, c.type, c.props, c.ref);
            return;
          case Rb:
            throw Error("Portals are not currently supported by the server renderer. Render them conditionally so that they only appear on the client render.");
          case ac:
            var d = c._init;
            c = d(c._payload);
            Z(a, b, c);
            return;
        }
        if (qa(c)) {
          $c(a, b, c);
          return;
        }
        null === c || "object" !== typeof c ? d = null : (d = fc && c[fc] || c["@@iterator"], d = "function" === typeof d ? d : null);
        if (d && (d = d.call(c))) {
          c = d.next();
          if (!c.done) {
            var f = [];
            do
              f.push(c.value), c = d.next();
            while (!c.done);
            $c(a, b, f);
          }
          return;
        }
        a = Object.prototype.toString.call(c);
        throw Error("Objects are not valid as a React child (found: " + ("[object Object]" === a ? "object with keys {" + Object.keys(c).join(", ") + "}" : a) + "). If you meant to render a collection of children, use an array instead.");
      }
      "string" === typeof c ? (d = b.blockedSegment, d.lastPushedText = Aa(b.blockedSegment.chunks, c, a.responseState, d.lastPushedText)) : "number" === typeof c && (d = b.blockedSegment, d.lastPushedText = Aa(
        b.blockedSegment.chunks,
        "" + c,
        a.responseState,
        d.lastPushedText
      ));
    }
    function $c(a, b, c) {
      for (var d = c.length, f = 0; f < d; f++) {
        var e = b.treeContext;
        b.treeContext = rc(e, d, f);
        try {
          Yc(a, b, c[f]);
        } finally {
          b.treeContext = e;
        }
      }
    }
    function Yc(a, b, c) {
      var d = b.blockedSegment.formatContext, f = b.legacyContext, e = b.context;
      try {
        return Z(a, b, c);
      } catch (m) {
        if (Ec(), "object" === typeof m && null !== m && "function" === typeof m.then) {
          c = m;
          var g = b.blockedSegment, h = Sc(a, g.chunks.length, null, g.formatContext, g.lastPushedText, true);
          g.children.push(h);
          g.lastPushedText = false;
          a = Rc(a, b.node, b.blockedBoundary, h, b.abortSet, b.legacyContext, b.context, b.treeContext).ping;
          c.then(a, a);
          b.blockedSegment.formatContext = d;
          b.legacyContext = f;
          b.context = e;
          nc(e);
        } else throw b.blockedSegment.formatContext = d, b.legacyContext = f, b.context = e, nc(e), m;
      }
    }
    function ad(a) {
      var b = a.blockedBoundary;
      a = a.blockedSegment;
      a.status = 3;
      bd(this, b, a);
    }
    function cd(a, b, c) {
      var d = a.blockedBoundary;
      a.blockedSegment.status = 3;
      null === d ? (b.allPendingTasks--, 2 !== b.status && (b.status = 2, null !== b.destination && b.destination.end())) : (d.pendingTasks--, d.forceClientRender || (d.forceClientRender = true, d.errorDigest = b.onError(void 0 === c ? Error("The render was aborted by the server without a reason.") : c), d.parentFlushed && b.clientRenderedBoundaries.push(d)), d.fallbackAbortableTasks.forEach(function(a2) {
        return cd(a2, b, c);
      }), d.fallbackAbortableTasks.clear(), b.allPendingTasks--, 0 === b.allPendingTasks && (a = b.onAllReady, a()));
    }
    function Zc(a, b) {
      if (0 === b.chunks.length && 1 === b.children.length && null === b.children[0].boundary) {
        var c = b.children[0];
        c.id = b.id;
        c.parentFlushed = true;
        1 === c.status && Zc(a, c);
      } else a.completedSegments.push(b);
    }
    function bd(a, b, c) {
      if (null === b) {
        if (c.parentFlushed) {
          if (null !== a.completedRootSegment) throw Error("There can only be one root segment. This is a bug in React.");
          a.completedRootSegment = c;
        }
        a.pendingRootTasks--;
        0 === a.pendingRootTasks && (a.onShellError = X, b = a.onShellReady, b());
      } else b.pendingTasks--, b.forceClientRender || (0 === b.pendingTasks ? (c.parentFlushed && 1 === c.status && Zc(b, c), b.parentFlushed && a.completedBoundaries.push(b), b.fallbackAbortableTasks.forEach(ad, a), b.fallbackAbortableTasks.clear()) : c.parentFlushed && 1 === c.status && (Zc(b, c), 1 === b.completedSegments.length && b.parentFlushed && a.partialBoundaries.push(b)));
      a.allPendingTasks--;
      0 === a.allPendingTasks && (a = a.onAllReady, a());
    }
    function Qc(a) {
      if (2 !== a.status) {
        var b = P, c = Nc.current;
        Nc.current = Mc;
        var d = Lc;
        Lc = a.responseState;
        try {
          var f = a.pingedTasks, e;
          for (e = 0; e < f.length; e++) {
            var g = f[e];
            var h = a, m = g.blockedSegment;
            if (0 === m.status) {
              nc(g.context);
              try {
                Z(h, g, g.node), m.lastPushedText && m.textEmbedded && m.chunks.push(za), g.abortSet.delete(g), m.status = 1, bd(h, g.blockedBoundary, m);
              } catch (E) {
                if (Ec(), "object" === typeof E && null !== E && "function" === typeof E.then) {
                  var n = g.ping;
                  E.then(n, n);
                } else {
                  g.abortSet.delete(g);
                  m.status = 4;
                  var p = g.blockedBoundary, v = E, C = Y(h, v);
                  null === p ? Tc(h, v) : (p.pendingTasks--, p.forceClientRender || (p.forceClientRender = true, p.errorDigest = C, p.parentFlushed && h.clientRenderedBoundaries.push(p)));
                  h.allPendingTasks--;
                  if (0 === h.allPendingTasks) {
                    var D = h.onAllReady;
                    D();
                  }
                }
              } finally {
              }
            }
          }
          f.splice(0, e);
          null !== a.destination && dd(a, a.destination);
        } catch (E) {
          Y(a, E), Tc(a, E);
        } finally {
          Lc = d, Nc.current = c, c === Mc && nc(b);
        }
      }
    }
    function ed(a, b, c) {
      c.parentFlushed = true;
      switch (c.status) {
        case 0:
          var d = c.id = a.nextSegmentId++;
          c.lastPushedText = false;
          c.textEmbedded = false;
          a = a.responseState;
          r(b, Sa);
          r(b, a.placeholderPrefix);
          a = d.toString(16);
          r(b, a);
          return w(b, Ta);
        case 1:
          c.status = 2;
          var f = true;
          d = c.chunks;
          var e = 0;
          c = c.children;
          for (var g = 0; g < c.length; g++) {
            for (f = c[g]; e < f.index; e++) r(b, d[e]);
            f = fd(a, b, f);
          }
          for (; e < d.length - 1; e++) r(b, d[e]);
          e < d.length && (f = w(b, d[e]));
          return f;
        default:
          throw Error("Aborted, errored or already flushed boundaries should not be flushed again. This is a bug in React.");
      }
    }
    function fd(a, b, c) {
      var d = c.boundary;
      if (null === d) return ed(a, b, c);
      d.parentFlushed = true;
      if (d.forceClientRender) d = d.errorDigest, w(b, Xa), r(b, Za), d && (r(b, ab), r(b, F(d)), r(b, $a)), w(b, bb), ed(a, b, c);
      else if (0 < d.pendingTasks) {
        d.rootSegmentID = a.nextSegmentId++;
        0 < d.completedSegments.length && a.partialBoundaries.push(d);
        var f = a.responseState;
        var e = f.nextSuspenseID++;
        f = x(f.boundaryPrefix + e.toString(16));
        d = d.id = f;
        cb(b, a.responseState, d);
        ed(a, b, c);
      } else if (d.byteSize > a.progressiveChunkSize) d.rootSegmentID = a.nextSegmentId++, a.completedBoundaries.push(d), cb(b, a.responseState, d.id), ed(a, b, c);
      else {
        w(b, Ua);
        c = d.completedSegments;
        if (1 !== c.length) throw Error("A previously unvisited boundary must have exactly one root segment. This is a bug in React.");
        fd(a, b, c[0]);
      }
      return w(b, Ya);
    }
    function gd(a, b, c) {
      yb(b, a.responseState, c.formatContext, c.id);
      fd(a, b, c);
      return zb(b, c.formatContext);
    }
    function hd(a, b, c) {
      for (var d = c.completedSegments, f = 0; f < d.length; f++) id(a, b, c, d[f]);
      d.length = 0;
      a = a.responseState;
      d = c.id;
      c = c.rootSegmentID;
      r(b, a.startInlineScript);
      a.sentCompleteBoundaryFunction ? r(b, Gb) : (a.sentCompleteBoundaryFunction = true, r(b, Fb));
      if (null === d) throw Error("An ID must have been assigned before we can complete the boundary.");
      c = c.toString(16);
      r(b, d);
      r(b, Hb);
      r(b, a.segmentPrefix);
      r(b, c);
      return w(b, Ib);
    }
    function id(a, b, c, d) {
      if (2 === d.status) return true;
      var f = d.id;
      if (-1 === f) {
        if (-1 === (d.id = c.rootSegmentID)) throw Error("A root segment ID must have been assigned by now. This is a bug in React.");
        return gd(a, b, d);
      }
      gd(a, b, d);
      a = a.responseState;
      r(b, a.startInlineScript);
      a.sentCompleteSegmentFunction ? r(b, Bb) : (a.sentCompleteSegmentFunction = true, r(b, Ab));
      r(b, a.segmentPrefix);
      f = f.toString(16);
      r(b, f);
      r(b, Cb);
      r(b, a.placeholderPrefix);
      r(b, f);
      return w(b, Db);
    }
    function dd(a, b) {
      k = new Uint8Array(2048);
      l = 0;
      q = true;
      try {
        var c = a.completedRootSegment;
        if (null !== c && 0 === a.pendingRootTasks) {
          fd(a, b, c);
          a.completedRootSegment = null;
          var d = a.responseState.bootstrapChunks;
          for (c = 0; c < d.length - 1; c++) r(b, d[c]);
          c < d.length && w(b, d[c]);
        }
        var f = a.clientRenderedBoundaries, e;
        for (e = 0; e < f.length; e++) {
          var g = f[e];
          d = b;
          var h = a.responseState, m = g.id, n = g.errorDigest, p = g.errorMessage, v = g.errorComponentStack;
          r(d, h.startInlineScript);
          h.sentClientRenderFunction ? r(d, Kb) : (h.sentClientRenderFunction = true, r(d, Jb));
          if (null === m) throw Error("An ID must have been assigned before we can complete the boundary.");
          r(d, m);
          r(d, Lb);
          if (n || p || v) r(d, Nb), r(d, Pb(n || ""));
          if (p || v) r(d, Nb), r(d, Pb(p || ""));
          v && (r(d, Nb), r(d, Pb(v)));
          if (!w(d, Mb)) {
            a.destination = null;
            e++;
            f.splice(0, e);
            return;
          }
        }
        f.splice(0, e);
        var C = a.completedBoundaries;
        for (e = 0; e < C.length; e++) if (!hd(a, b, C[e])) {
          a.destination = null;
          e++;
          C.splice(0, e);
          return;
        }
        C.splice(0, e);
        ca(b);
        k = new Uint8Array(2048);
        l = 0;
        q = true;
        var D = a.partialBoundaries;
        for (e = 0; e < D.length; e++) {
          var E = D[e];
          a: {
            f = a;
            g = b;
            var na = E.completedSegments;
            for (h = 0; h < na.length; h++) if (!id(f, g, E, na[h])) {
              h++;
              na.splice(0, h);
              var Eb = false;
              break a;
            }
            na.splice(0, h);
            Eb = true;
          }
          if (!Eb) {
            a.destination = null;
            e++;
            D.splice(0, e);
            return;
          }
        }
        D.splice(0, e);
        var oa = a.completedBoundaries;
        for (e = 0; e < oa.length; e++) if (!hd(a, b, oa[e])) {
          a.destination = null;
          e++;
          oa.splice(0, e);
          return;
        }
        oa.splice(0, e);
      } finally {
        ca(b), "function" === typeof b.flush && b.flush(), 0 === a.allPendingTasks && 0 === a.pingedTasks.length && 0 === a.clientRenderedBoundaries.length && 0 === a.completedBoundaries.length && b.end();
      }
    }
    function jd(a) {
      setImmediate(function() {
        return Qc(a);
      });
    }
    function kd(a, b) {
      if (1 === a.status) a.status = 2, b.destroy(a.fatalError);
      else if (2 !== a.status && null === a.destination) {
        a.destination = b;
        try {
          dd(a, b);
        } catch (c) {
          Y(a, c), Tc(a, c);
        }
      }
    }
    function ld(a, b) {
      try {
        var c = a.abortableTasks;
        c.forEach(function(c2) {
          return cd(c2, a, b);
        });
        c.clear();
        null !== a.destination && dd(a, a.destination);
      } catch (d) {
        Y(a, d), Tc(a, d);
      }
    }
    function md(a, b) {
      return function() {
        return kd(b, a);
      };
    }
    function nd(a, b) {
      return function() {
        return ld(a, b);
      };
    }
    function od(a, b) {
      var c = b ? b.identifierPrefix : void 0, d = b ? b.nonce : void 0, f = b ? b.bootstrapScriptContent : void 0, e = b ? b.bootstrapScripts : void 0;
      var g = b ? b.bootstrapModules : void 0;
      c = void 0 === c ? "" : c;
      d = void 0 === d ? ra : x('<script nonce="' + F(d) + '">');
      var h = [];
      void 0 !== f && h.push(d, ("" + f).replace(wa, xa), sa);
      if (void 0 !== e) for (f = 0; f < e.length; f++) h.push(ta, F(e[f]), va);
      if (void 0 !== g) for (e = 0; e < g.length; e++) h.push(ua, F(g[e]), va);
      g = {
        bootstrapChunks: h,
        startInlineScript: d,
        placeholderPrefix: x(c + "P:"),
        segmentPrefix: x(c + "S:"),
        boundaryPrefix: c + "B:",
        idPrefix: c,
        nextSuspenseID: 0,
        sentCompleteSegmentFunction: false,
        sentCompleteBoundaryFunction: false,
        sentClientRenderFunction: false
      };
      e = b ? b.namespaceURI : void 0;
      e = G("http://www.w3.org/2000/svg" === e ? 2 : "http://www.w3.org/1998/Math/MathML" === e ? 3 : 0, null);
      f = b ? b.progressiveChunkSize : void 0;
      d = b ? b.onError : void 0;
      h = b ? b.onAllReady : void 0;
      var m = b ? b.onShellReady : void 0, n = b ? b.onShellError : void 0;
      b = [];
      c = /* @__PURE__ */ new Set();
      g = {
        destination: null,
        responseState: g,
        progressiveChunkSize: void 0 === f ? 12800 : f,
        status: 0,
        fatalError: null,
        nextSegmentId: 0,
        allPendingTasks: 0,
        pendingRootTasks: 0,
        completedRootSegment: null,
        abortableTasks: c,
        pingedTasks: b,
        clientRenderedBoundaries: [],
        completedBoundaries: [],
        partialBoundaries: [],
        onError: void 0 === d ? Oc : d,
        onAllReady: void 0 === h ? X : h,
        onShellReady: void 0 === m ? X : m,
        onShellError: void 0 === n ? X : n,
        onFatalError: X
      };
      e = Sc(g, 0, null, e, false, false);
      e.parentFlushed = true;
      a = Rc(g, a, null, e, c, hc, null, qc);
      b.push(a);
      return g;
    }
    exports2.renderToPipeableStream = function(a, b) {
      var c = od(a, b), d = false;
      jd(c);
      return { pipe: function(a2) {
        if (d) throw Error("React currently only supports piping to one writable stream.");
        d = true;
        kd(c, a2);
        a2.on("drain", md(a2, c));
        a2.on("error", nd(c, Error("The destination stream errored while writing data.")));
        a2.on("close", nd(c, Error("The destination stream closed early.")));
        return a2;
      }, abort: function(a2) {
        ld(c, a2);
      } };
    };
    exports2.version = "18.3.1";
  }
});

// node_modules/react-dom/server.node.js
var require_server_node = __commonJS({
  "node_modules/react-dom/server.node.js"(exports2) {
    "use strict";
    var l;
    var s;
    if (true) {
      l = require_react_dom_server_legacy_node_production_min();
      s = require_react_dom_server_node_production_min();
    } else {
      l = null;
      s = null;
    }
    exports2.version = l.version;
    exports2.renderToString = l.renderToString;
    exports2.renderToStaticMarkup = l.renderToStaticMarkup;
    exports2.renderToNodeStream = l.renderToNodeStream;
    exports2.renderToStaticNodeStream = l.renderToStaticNodeStream;
    exports2.renderToPipeableStream = s.renderToPipeableStream;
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
  React: () => import_react10.default,
  Ribbon: () => Ribbon,
  renderToStaticMarkup: () => import_server.renderToStaticMarkup
});
module.exports = __toCommonJS(stdin_exports);
var import_react10 = __toESM(require_react());
var import_server = __toESM(require_server_node());

// src/components/Ribbon.tsx
var import_react9 = __toESM(require_react(), 1);

// src/services/defaults.ts
var ZIHAO_OPTIONS = [
  { label: "\u521D\u53F7", arg: 0, pt: 42 },
  { label: "\u5C0F\u521D", arg: 0.5, pt: 36 },
  { label: "\u4E00\u53F7", arg: 1, pt: 26 },
  { label: "\u5C0F\u4E00", arg: 1.5, pt: 24 },
  { label: "\u4E8C\u53F7", arg: 2, pt: 22 },
  { label: "\u5C0F\u4E8C", arg: 2.5, pt: 18 },
  { label: "\u4E09\u53F7", arg: 3, pt: 16 },
  { label: "\u5C0F\u4E09", arg: 3.5, pt: 15 },
  { label: "\u56DB\u53F7", arg: 4, pt: 14 },
  { label: "\u5C0F\u56DB", arg: 4.5, pt: 12 },
  { label: "\u4E94\u53F7", arg: 5, pt: 10.5 },
  { label: "\u5C0F\u4E94", arg: 5.5, pt: 9 },
  { label: "\u516D\u53F7", arg: 6, pt: 7.5 },
  { label: "\u5C0F\u516D", arg: 6.5, pt: 6.5 },
  { label: "\u4E03\u53F7", arg: 7, pt: 5.5 },
  { label: "\u516B\u53F7", arg: 8, pt: 5 }
];

// src/services/fonts.ts
var FONT_ALIASES = {
  dengxian: ["DengXian"],
  \u7B49\u7EBF: ["DengXian"],
  simsun: ["SimSun", "NSimSun"],
  \u5B8B\u4F53: ["SimSun"],
  "noto serif cjk sc": ["Noto Serif CJK SC", "Noto Serif SC"],
  "noto serif sc": ["Noto Serif SC", "Noto Serif CJK SC"],
  "microsoft yahei": ["Microsoft YaHei"],
  \u5FAE\u8F6F\u96C5\u9ED1: ["Microsoft YaHei"],
  simhei: ["SimHei"],
  \u9ED1\u4F53: ["SimHei"],
  kaiti: ["KaiTi"],
  \u6977\u4F53: ["KaiTi"]
};
function normalizeFontKey(name) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}
function resolveFontFamily(name, installed) {
  const key = normalizeFontKey(name);
  if (!key) return null;
  const byKey = /* @__PURE__ */ new Map();
  for (const family of installed) byKey.set(normalizeFontKey(family), family);
  const direct = byKey.get(key);
  if (direct) return direct;
  for (const candidate of FONT_ALIASES[key] ?? []) {
    const hit = byKey.get(normalizeFontKey(candidate));
    if (hit) return hit;
  }
  return null;
}
function buildFontChoices(current, installed) {
  const list = [];
  const seen = /* @__PURE__ */ new Set();
  const add = (f) => {
    const key = normalizeFontKey(f);
    if (!key || seen.has(key)) return;
    seen.add(key);
    list.push(f);
  };
  if (current && current !== "\u6DF7\u5408") {
    add(resolveFontFamily(current, installed) ?? current);
  }
  for (const f of installed) add(f);
  return list;
}

// src/editor/typstModel.ts
var DESIGN_PRESETS = [
  { id: "classic", label: "\u7ECF\u5178\u84DD", headingColor: "#1f4e79", linkColor: "#2b579a" },
  { id: "ink", label: "\u6C34\u58A8", headingColor: "#1f1f1f", linkColor: "#4b5563" },
  { id: "emerald", label: "\u677E\u77F3\u7EFF", headingColor: "#0f5f52", linkColor: "#0d7a68" },
  { id: "crimson", label: "\u6731\u7802", headingColor: "#8c1d1d", linkColor: "#b91c1c" },
  { id: "violet", label: "\u7D2B\u85E4", headingColor: "#4c1d95", linkColor: "#6d28d9" }
];
function buildSizeOptions() {
  const zh = ZIHAO_OPTIONS.map((o) => ({
    label: `${o.label}\uFF08${o.pt}pt\uFF09`,
    value: `zh:${o.arg}`,
    mode: "zh",
    arg: o.arg,
    pt: o.pt
  }));
  const pts = [5, 5.5, 6.5, 7.5, 8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
  const ptOptions = pts.filter((pt) => !ZIHAO_OPTIONS.some((o) => o.pt === pt)).map((pt) => ({
    label: `${pt} pt`,
    value: `pt:${pt}`,
    mode: "pt",
    pt
  }));
  return [...zh, ...ptOptions];
}

// src/editor/styles.ts
var BUILTIN_STYLES = [
  // 主行（样式库预览块）
  { id: "body", label: "\u6B63\u6587", group: "main", kind: "paragraph", builtin: true, description: "\u666E\u901A\u6B63\u6587\u6BB5\u843D\uFF08\u6E05\u9664\u5B57\u7B26\u6837\u5F0F\uFF09" },
  { id: "no-spacing", label: "\u65E0\u95F4\u9694", group: "main", kind: "paragraph", builtin: true, description: "\u6B63\u6587\u6BB5\u843D\uFF1B\u6BB5\u8DDD\u7531\u6587\u6863\u6BB5\u843D\u8BBE\u7F6E\u63A7\u5236\uFF08\u65E0\u95F4\u9694\u4E0D\u8FFD\u52A0\u6BB5\u8DDD\uFF09" },
  { id: "h1", label: "\u6807\u9898 1", group: "main", kind: "paragraph", headingLevel: 1, builtin: true, description: "\u4E00\u7EA7\u6807\u9898\uFF08Typst =\uFF09" },
  { id: "h2", label: "\u6807\u9898 2", group: "main", kind: "paragraph", headingLevel: 2, builtin: true, description: "\u4E8C\u7EA7\u6807\u9898\uFF08Typst ==\uFF09" },
  { id: "title", label: "\u6807\u9898", group: "main", kind: "character", bold: true, sizePt: 22, builtin: true, description: "\u6587\u6863\u6807\u9898\uFF08\u6574\u6BB5\u52A0\u7C97 + 22pt\uFF09" },
  { id: "subtitle", label: "\u526F\u6807\u9898", group: "main", kind: "character", italic: true, color: "#5b677c", sizePt: 14, builtin: true, description: "\u526F\u6807\u9898\uFF0814pt \u659C\u4F53\u7070\u84DD\uFF09" },
  // 展开菜单：强调
  { id: "subtle-emphasis", label: "\u4E0D\u660E\u663E\u5F3A\u8C03", group: "emphasis", kind: "character", italic: true, color: "#4b5563", builtin: true },
  { id: "emphasis", label: "\u5F3A\u8C03", group: "emphasis", kind: "character", italic: true, builtin: true },
  { id: "intense-emphasis", label: "\u660E\u663E\u5F3A\u8C03", group: "emphasis", kind: "character", bold: true, italic: true, builtin: true },
  { id: "strong-point", label: "\u8981\u70B9", group: "emphasis", kind: "character", bold: true, color: "#1f4e79", builtin: true },
  { id: "quote", label: "\u5F15\u7528", group: "emphasis", kind: "character", italic: true, color: "#6b7280", builtin: true },
  { id: "intense-quote", label: "\u660E\u663E\u5F15\u7528", group: "emphasis", kind: "block", block: "blockquote", builtin: true, description: "\u6574\u6BB5\u6620\u5C04\u4E3A Typst #quote" },
  // 展开菜单：参考
  { id: "subtle-reference", label: "\u4E0D\u660E\u663E\u53C2\u8003", group: "reference", kind: "character", sizePt: 9, color: "#6b7280", builtin: true },
  { id: "intense-reference", label: "\u660E\u663E\u53C2\u8003", group: "reference", kind: "character", bold: true, underline: true, color: "#8c1d1d", builtin: true },
  { id: "book-title", label: "\u4E66\u7C4D\u6807\u9898", group: "reference", kind: "character", italic: true, color: "#1f4e79", builtin: true },
  { id: "list-paragraph", label: "\u5217\u8868\u6BB5\u843D", group: "reference", kind: "block", block: "bulletList", builtin: true, description: "\u5207\u6362\u9879\u76EE\u7B26\u53F7\u5217\u8868" }
];
function allStyles(custom) {
  return [...BUILTIN_STYLES, ...custom];
}
function findStyle(id, custom) {
  return allStyles(custom).find((s) => s.id === id);
}

// src/components/TableDialogs.tsx
var import_react = __toESM(require_react(), 1);
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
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

// node_modules/@fluentui/react-icons/lib/utils/createFluentIcon.js
var React4 = __toESM(require_react(), 1);

// node_modules/@griffel/core/src/constants.js
var __GLOBAL__ = typeof window === "undefined" ? global : window;
var __NAMESPACE_PREFIX__ = "@griffel/";
function getGlobalVar(name, defaultValue) {
  if (!__GLOBAL__[Symbol.for(__NAMESPACE_PREFIX__ + name)]) {
    __GLOBAL__[Symbol.for(__NAMESPACE_PREFIX__ + name)] = defaultValue;
  }
  return __GLOBAL__[Symbol.for(__NAMESPACE_PREFIX__ + name)];
}
var DEFINITION_LOOKUP_TABLE = /* @__PURE__ */ getGlobalVar("DEFINITION_LOOKUP_TABLE", {});
var DATA_BUCKET_ATTR = "data-make-styles-bucket";
var DATA_PRIORITY_ATTR = "data-priority";
var DATA_CONTAINER_ATTR = "data-container";
var SEQUENCE_HASH_LENGTH = 7;
var SEQUENCE_PREFIX = "___";
var DEBUG_SEQUENCE_SEPARATOR = "_";
var SEQUENCE_SIZE = true ? SEQUENCE_PREFIX.length + SEQUENCE_HASH_LENGTH : SEQUENCE_PREFIX.length + SEQUENCE_HASH_LENGTH + DEBUG_SEQUENCE_SEPARATOR.length + SEQUENCE_HASH_LENGTH;
var LOOKUP_DEFINITIONS_INDEX = 0;
var LOOKUP_DIR_INDEX = 1;

// node_modules/@emotion/hash/dist/emotion-hash.esm.js
function murmur2(str) {
  var h = 0;
  var k, i = 0, len = str.length;
  for (; len >= 4; ++i, len -= 4) {
    k = str.charCodeAt(i) & 255 | (str.charCodeAt(++i) & 255) << 8 | (str.charCodeAt(++i) & 255) << 16 | (str.charCodeAt(++i) & 255) << 24;
    k = /* Math.imul(k, m): */
    (k & 65535) * 1540483477 + ((k >>> 16) * 59797 << 16);
    k ^= /* k >>> r: */
    k >>> 24;
    h = /* Math.imul(k, m): */
    (k & 65535) * 1540483477 + ((k >>> 16) * 59797 << 16) ^ /* Math.imul(h, m): */
    (h & 65535) * 1540483477 + ((h >>> 16) * 59797 << 16);
  }
  switch (len) {
    case 3:
      h ^= (str.charCodeAt(i + 2) & 255) << 16;
    case 2:
      h ^= (str.charCodeAt(i + 1) & 255) << 8;
    case 1:
      h ^= str.charCodeAt(i) & 255;
      h = /* Math.imul(h, m): */
      (h & 65535) * 1540483477 + ((h >>> 16) * 59797 << 16);
  }
  h ^= h >>> 13;
  h = /* Math.imul(h, m): */
  (h & 65535) * 1540483477 + ((h >>> 16) * 59797 << 16);
  return ((h ^ h >>> 15) >>> 0).toString(36);
}

// node_modules/@griffel/core/src/runtime/utils/hashSequence.js
function padEndHash(value) {
  const hashLength = value.length;
  if (hashLength === SEQUENCE_HASH_LENGTH) {
    return value;
  }
  for (let i = hashLength; i < SEQUENCE_HASH_LENGTH; i++) {
    value += "0";
  }
  return value;
}
function hashSequence(classes, dir, sequenceIds = []) {
  if (true) {
    return SEQUENCE_PREFIX + padEndHash(murmur2(classes + dir));
  }
  return SEQUENCE_PREFIX + padEndHash(murmur2(classes + dir)) + DEBUG_SEQUENCE_SEPARATOR + padEndHash(murmur2(sequenceIds.join("")));
}

// node_modules/@griffel/core/src/runtime/reduceToClassNameForSlots.js
function reduceToClassName(classMap, dir) {
  let classString = "";
  let hashString = "";
  for (const propertyHash in classMap) {
    const classNameMapping = classMap[propertyHash];
    if (classNameMapping === 0) {
      hashString += propertyHash + " ";
      continue;
    }
    const hasRTLClassName = Array.isArray(classNameMapping);
    const className = dir === "rtl" ? (hasRTLClassName ? classNameMapping[1] : classNameMapping) + " " : (hasRTLClassName ? classNameMapping[0] : classNameMapping) + " ";
    classString += className;
    hashString += className;
  }
  return [classString.slice(0, -1), hashString.slice(0, -1)];
}
function reduceToClassNameForSlots(classesMapBySlot, dir) {
  const classNamesForSlots = {};
  for (const slotName in classesMapBySlot) {
    const [slotClasses, slotClassesHash] = reduceToClassName(classesMapBySlot[slotName], dir);
    if (slotClassesHash === "") {
      classNamesForSlots[slotName] = "";
      continue;
    }
    const sequenceHash = hashSequence(slotClassesHash, dir);
    const resultSlotClasses = sequenceHash + (slotClasses === "" ? "" : " " + slotClasses);
    DEFINITION_LOOKUP_TABLE[sequenceHash] = [classesMapBySlot[slotName], dir];
    classNamesForSlots[slotName] = resultSlotClasses;
  }
  return classNamesForSlots;
}

// node_modules/@griffel/core/src/mergeClasses.js
var mergeClassesCachedResults = {};
function mergeClasses() {
  let dir = null;
  let resultClassName = "";
  let sequenceMatch = "";
  const sequencesIds = new Array(arguments.length);
  let containsResetClassName = "";
  for (let i = 0; i < arguments.length; i++) {
    const className = arguments[i];
    if (typeof className === "string" && className !== "") {
      const sequenceIndex = className.indexOf(SEQUENCE_PREFIX);
      if (sequenceIndex === -1) {
        if (false) {
          className.split(" ").forEach((entry) => {
            if (entry.startsWith(RESET_HASH_PREFIX) && DEBUG_RESET_CLASSES[entry]) {
              if (containsResetClassName) {
                console.error(`mergeClasses(): a passed string contains multiple classes produced by makeResetStyles (${className} & ${resultClassName}, this will lead to non-deterministic behavior. Learn more:https://griffel.js.org/react/api/make-reset-styles#limitations
Source string: ${className}`);
              } else {
                containsResetClassName = entry;
              }
            }
          });
        }
        resultClassName += className + " ";
      } else {
        const sequenceId = className.substr(sequenceIndex, SEQUENCE_SIZE);
        if (sequenceIndex > 0) {
          resultClassName += className.slice(0, sequenceIndex);
        }
        sequenceMatch += sequenceId;
        sequencesIds[i] = sequenceId;
      }
      if (false) {
        if (className.indexOf(SEQUENCE_PREFIX, sequenceIndex + 1) !== -1) {
          console.error(`mergeClasses(): a passed string contains multiple identifiers of atomic classes (classes that start with "${SEQUENCE_PREFIX}"), it's possible that passed classes were concatenated in a wrong way. Source string: ${className}`);
        }
      }
    }
  }
  if (sequenceMatch === "") {
    return resultClassName.slice(0, -1);
  }
  const mergeClassesResult = mergeClassesCachedResults[sequenceMatch];
  if (mergeClassesResult !== void 0) {
    return resultClassName + mergeClassesResult;
  }
  const sequenceMappings = [];
  for (let i = 0; i < arguments.length; i++) {
    const sequenceId = sequencesIds[i];
    if (sequenceId) {
      const sequenceMapping = DEFINITION_LOOKUP_TABLE[sequenceId];
      if (sequenceMapping) {
        sequenceMappings.push(sequenceMapping[LOOKUP_DEFINITIONS_INDEX]);
        if (false) {
          if (dir !== null && dir !== sequenceMapping[LOOKUP_DIR_INDEX]) {
            console.error(`mergeClasses(): a passed string contains an identifier (${sequenceId}) that has different direction (dir="${sequenceMapping[1] ? "rtl" : "ltr"}") setting than other classes. This is not supported. Source string: ${arguments[i]}`);
          }
        }
        dir = sequenceMapping[LOOKUP_DIR_INDEX];
      } else {
        if (false) {
          console.error(`mergeClasses(): a passed string contains an identifier (${sequenceId}) that does not match any entry in cache. Source string: ${arguments[i]}`);
        }
      }
    }
  }
  const resultClassesMap = Object.assign.apply(
    Object,
    // .assign() mutates the first object, we can't mutate mappings as it will produce invalid results later
    [{}].concat(sequenceMappings)
  );
  const [atomicClasses, classesMapHash] = reduceToClassName(resultClassesMap, dir);
  const newSequenceHash = hashSequence(classesMapHash, dir, sequencesIds);
  const newClassName = newSequenceHash + " " + atomicClasses;
  mergeClassesCachedResults[sequenceMatch] = newClassName;
  DEFINITION_LOOKUP_TABLE[newSequenceHash] = [resultClassesMap, dir];
  return resultClassName + newClassName;
}

// node_modules/@griffel/core/src/runtime/utils/normalizeCSSBucketEntry.js
function normalizeCSSBucketEntry(entry) {
  if (!Array.isArray(entry)) {
    return [entry];
  }
  if (false) {
    throw new Error("CSS Bucket contains an entry with greater than 2 items, please report this to https://github.com/microsoft/griffel/issues");
  }
  return entry;
}

// node_modules/@griffel/core/src/renderer/createIsomorphicStyleSheet.js
function createIsomorphicStyleSheet(styleElement, bucketName, priority, elementAttributes) {
  const __cssRulesForSSR = [];
  elementAttributes[DATA_BUCKET_ATTR] = bucketName;
  elementAttributes[DATA_PRIORITY_ATTR] = String(priority);
  if (styleElement) {
    for (const attrName in elementAttributes) {
      styleElement.setAttribute(attrName, elementAttributes[attrName]);
    }
  }
  function insertRule(rule) {
    if (styleElement === null || styleElement === void 0 ? void 0 : styleElement.sheet) {
      return styleElement.sheet.insertRule(rule, styleElement.sheet.cssRules.length);
    }
    return __cssRulesForSSR.push(rule);
  }
  return {
    elementAttributes,
    insertRule,
    element: styleElement,
    bucketName,
    cssRules() {
      if (styleElement === null || styleElement === void 0 ? void 0 : styleElement.sheet) {
        return Array.from(styleElement.sheet.cssRules).map((cssRule) => cssRule.cssText);
      }
      return __cssRulesForSSR;
    }
  };
}

// node_modules/@griffel/core/src/renderer/getStyleSheetForBucket.js
var styleBucketOrdering = [
  // reset styles
  "r",
  // catch-all
  "d",
  // link
  "l",
  // visited
  "v",
  // focus-within
  "w",
  // focus
  "f",
  // focus-visible
  "i",
  // hover
  "h",
  // active
  "a",
  // at rules for reset styles
  "s",
  // keyframes
  "k",
  // at-rules
  "t",
  // @media rules
  "m",
  // @container rules (legacy/shared)
  "c",
  // @container rules (sorted)
  "x"
];
var styleBucketOrderingMap = /* @__PURE__ */ styleBucketOrdering.reduce((acc, cur, j) => {
  acc[cur] = j;
  return acc;
}, {});
function getStyleSheetKey(bucketName, mediaValue, priority) {
  if (bucketName === "m" || bucketName === "x") {
    return bucketName + mediaValue + priority;
  }
  return bucketName + priority;
}
function getStyleSheetForBucket(bucketName, targetDocument, insertionPoint, renderer, metadata = {}) {
  var _a, _b;
  const isMediaBucket = bucketName === "m";
  const isContainerBucket = bucketName === "x";
  const media = metadata["m"];
  const container = metadata["x"];
  const priority = (_a = metadata["p"]) !== null && _a !== void 0 ? _a : 0;
  const stylesheetKey = getStyleSheetKey(bucketName, (_b = container !== null && container !== void 0 ? container : media) !== null && _b !== void 0 ? _b : "0", priority);
  if (!renderer.stylesheets[stylesheetKey]) {
    const tag = targetDocument && targetDocument.createElement("style");
    const stylesheet = createIsomorphicStyleSheet(tag, bucketName, priority, {
      ...renderer.styleElementAttributes,
      ...isMediaBucket && { media },
      ...isContainerBucket && { [DATA_CONTAINER_ATTR]: container }
    });
    renderer.stylesheets[stylesheetKey] = stylesheet;
    if ((targetDocument === null || targetDocument === void 0 ? void 0 : targetDocument.head) && tag) {
      targetDocument.head.insertBefore(tag, findInsertionPoint(targetDocument, insertionPoint, bucketName, renderer, metadata));
    }
  }
  return renderer.stylesheets[stylesheetKey];
}
function isSameInsertionKey(elementA, bucketNameB, metadataB) {
  const elementBucketA = elementA.getAttribute(DATA_BUCKET_ATTR);
  const isSameBucket = elementBucketA === bucketNameB;
  if (isSameBucket) {
    if (bucketNameB === "m") {
      return metadataB["m"] === elementA.media;
    }
    if (bucketNameB === "x") {
      return metadataB["x"] === elementA.getAttribute(DATA_CONTAINER_ATTR);
    }
    return true;
  }
  return false;
}
function findInsertionPoint(targetDocument, insertionPoint, targetBucket, renderer, metadata = {}) {
  var _a, _b, _c;
  const targetOrder = styleBucketOrderingMap[targetBucket];
  const media = (_a = metadata["m"]) !== null && _a !== void 0 ? _a : "";
  const container = (_b = metadata["x"]) !== null && _b !== void 0 ? _b : "";
  const priority = (_c = metadata["p"]) !== null && _c !== void 0 ? _c : 0;
  let comparer = (el) => targetOrder - styleBucketOrderingMap[el.getAttribute(DATA_BUCKET_ATTR)];
  let styleElements = targetDocument.head.querySelectorAll(`[${DATA_BUCKET_ATTR}]`);
  if (targetBucket === "m" || targetBucket === "x") {
    const conditionElements = targetDocument.head.querySelectorAll(`[${DATA_BUCKET_ATTR}="${targetBucket}"]`);
    if (conditionElements.length) {
      styleElements = conditionElements;
      comparer = targetBucket === "m" ? (el) => renderer.compareMediaQueries(media, el.media) : (el) => {
        var _a2;
        return renderer.compareContainerQueries(container, (_a2 = el.getAttribute(DATA_CONTAINER_ATTR)) !== null && _a2 !== void 0 ? _a2 : "");
      };
    }
  }
  const comparerWithPriority = (el) => {
    if (isSameInsertionKey(el, targetBucket, metadata)) {
      return priority - Number(el.getAttribute(DATA_PRIORITY_ATTR));
    }
    return comparer(el);
  };
  const length = styleElements.length;
  let index = length - 1;
  while (index >= 0) {
    const styleElement = styleElements.item(index);
    if (comparerWithPriority(styleElement) > 0) {
      return styleElement.nextSibling;
    }
    index--;
  }
  if (length > 0) {
    return styleElements.item(0);
  }
  return insertionPoint ? insertionPoint.nextSibling : null;
}

// node_modules/@griffel/core/src/renderer/safeInsertRule.js
var ignoreSuffixes = /* @__PURE__ */ [
  "-moz-placeholder",
  "-moz-focus-inner",
  "-moz-focusring",
  "-ms-input-placeholder",
  "-moz-read-write",
  "-moz-read-only"
].join("|");
var ignoreSuffixesRegex = /* @__PURE__ */ new RegExp(`:(${ignoreSuffixes})`);
function safeInsertRule(sheet, ruleCSS) {
  try {
    sheet.insertRule(ruleCSS);
  } catch (e) {
    if (false) {
      console.error(`There was a problem inserting the following rule: "${ruleCSS}"`, e);
    }
  }
}

// node_modules/@griffel/core/src/renderer/createDOMRenderer.js
var lastIndex = 0;
var defaultCompareMediaQueries = (a, b) => a < b ? -1 : a > b ? 1 : 0;
function createDOMRenderer(targetDocument = typeof document === "undefined" ? void 0 : document, options = {}) {
  const {
    classNameHashSalt,
    unstable_filterCSSRule,
    insertionPoint,
    styleElementAttributes,
    compareMediaQueries = defaultCompareMediaQueries,
    // Container queries default to the same comparator as media queries; pass `compareCSSQueries`
    // from `@griffel/sort-css-queries` for numeric min-width / max-width ordering.
    compareContainerQueries = compareMediaQueries
  } = options;
  const renderer = {
    classNameHashSalt,
    insertionCache: {},
    stylesheets: {},
    styleElementAttributes: Object.freeze(styleElementAttributes),
    compareMediaQueries,
    compareContainerQueries,
    id: `d${lastIndex++}`,
    insertCSSRules(cssRules) {
      for (const styleBucketName in cssRules) {
        const cssRulesForBucket = cssRules[styleBucketName];
        for (let i = 0, l = cssRulesForBucket.length; i < l; i++) {
          const [ruleCSS, metadata] = normalizeCSSBucketEntry(cssRulesForBucket[i]);
          const sheet = getStyleSheetForBucket(styleBucketName, targetDocument, insertionPoint || null, renderer, metadata);
          if (renderer.insertionCache[ruleCSS]) {
            continue;
          }
          renderer.insertionCache[ruleCSS] = styleBucketName;
          if (false) {
            debugData.addCSSRule(ruleCSS);
          }
          if (unstable_filterCSSRule) {
            if (unstable_filterCSSRule(ruleCSS)) {
              safeInsertRule(sheet, ruleCSS);
            }
          } else {
            safeInsertRule(sheet, ruleCSS);
          }
        }
      }
    }
  };
  if (targetDocument && false) {
    injectDevTools(targetDocument);
  }
  return renderer;
}

// node_modules/@griffel/core/src/insertionFactory.js
var insertionFactory = () => {
  const insertionCache = {};
  return function insertStyles(renderer, cssRules) {
    if (insertionCache[renderer.id] === void 0) {
      renderer.insertCSSRules(cssRules);
      insertionCache[renderer.id] = true;
    }
  };
};

// node_modules/@griffel/core/src/__styles.js
function __styles(classesMapBySlot, cssRules, factory = insertionFactory) {
  const insertStyles = factory();
  let ltrClassNamesForSlots = null;
  let rtlClassNamesForSlots = null;
  let sourceURL;
  if (false) {
    sourceURL = getSourceURLfromError();
  }
  function computeClasses(options) {
    const { dir, renderer } = options;
    const isLTR = dir === "ltr";
    if (isLTR) {
      if (ltrClassNamesForSlots === null) {
        ltrClassNamesForSlots = reduceToClassNameForSlots(classesMapBySlot, dir);
      }
    } else {
      if (rtlClassNamesForSlots === null) {
        rtlClassNamesForSlots = reduceToClassNameForSlots(classesMapBySlot, dir);
      }
    }
    insertStyles(renderer, cssRules);
    const classNamesForSlots = isLTR ? ltrClassNamesForSlots : rtlClassNamesForSlots;
    if (false) {
      debugData.addSequenceDetails(classNamesForSlots, sourceURL);
    }
    return classNamesForSlots;
  }
  return computeClasses;
}

// node_modules/@griffel/react/src/utils/canUseDOM.js
function canUseDOM() {
  return typeof window !== "undefined" && !!(window.document && window.document.createElement);
}

// node_modules/@griffel/react/src/useInsertionEffect.js
var import_react2 = __toESM(require_react(), 1);
var useInsertionEffect = (
  // @ts-expect-error Hack to make sure that `useInsertionEffect` will not cause bundling issues in older React versions
  // eslint-disable-next-line no-useless-concat
  import_react2.default["useInsertionEffect"] ? import_react2.default["useInsertionEffect"] : void 0
);

// node_modules/@griffel/react/src/insertionFactory.js
var insertionFactory2 = () => {
  const insertionCache = {};
  return function insert(renderer, cssRules) {
    if (useInsertionEffect && canUseDOM()) {
      useInsertionEffect(() => {
        renderer.insertCSSRules(cssRules);
      }, [renderer, cssRules]);
      return;
    }
    if (insertionCache[renderer.id] === void 0) {
      renderer.insertCSSRules(cssRules);
      insertionCache[renderer.id] = true;
    }
  };
};

// node_modules/@griffel/react/src/RendererContext.js
var import_jsx_runtime2 = __toESM(require_jsx_runtime(), 1);
var import_react3 = __toESM(require_react(), 1);
var RendererContext = /* @__PURE__ */ (0, import_react3.createContext)(/* @__PURE__ */ createDOMRenderer());
function useRenderer() {
  return (0, import_react3.useContext)(RendererContext);
}

// node_modules/@griffel/react/src/TextDirectionContext.js
var import_jsx_runtime3 = __toESM(require_jsx_runtime(), 1);
var import_react4 = __toESM(require_react(), 1);
var TextDirectionContext = /* @__PURE__ */ (0, import_react4.createContext)("ltr");
function useTextDirection() {
  return (0, import_react4.useContext)(TextDirectionContext);
}

// node_modules/@griffel/react/src/__styles.js
function __styles2(classesMapBySlot, cssRules) {
  const getStyles = __styles(classesMapBySlot, cssRules, insertionFactory2);
  return function useClasses() {
    const dir = useTextDirection();
    const renderer = useRenderer();
    return getStyles({ dir, renderer });
  };
}

// node_modules/@fluentui/react-icons/lib/utils/useIconStyles.styles.js
var useStyles = __styles2({
  root: {
    mc9l5x: "f1w7gpdv",
    Bg96gwp: "fez10in"
  },
  rtl: {
    Bz10aip: "f13rod7r"
  }
}, {
  d: [".f1w7gpdv{display:inline;}", ".fez10in{line-height:0;}", ".f13rod7r{transform:scaleX(-1);}"]
});

// node_modules/@fluentui/react-icons/lib/contexts/IconDirectionContext.js
var React2 = __toESM(require_react(), 1);
var IconDirectionContext = React2.createContext(void 0);
var IconDirectionContextDefaultValue = {};
var IconDirectionContextProvider = IconDirectionContext.Provider;
var useIconContext = () => {
  const context = React2.useContext(IconDirectionContext);
  return context !== null && context !== void 0 ? context : IconDirectionContextDefaultValue;
};

// node_modules/@fluentui/react-icons/lib/utils/constants.js
var iconClassName = "fui-Icon";
var DATA_FUI_ICON = "data-fui-icon";

// node_modules/@fluentui/react-icons/lib/core/useBaseIconState.js
var useBaseIconState = (props, options) => {
  const {
    // remove unwanted props to be set on the svg/html element
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    filled,
    // consumed by the icon factory to scope color-icon ids, never a DOM attribute
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    idPrefix,
    title,
    primaryFill = "currentColor",
    ...rest
  } = props;
  const state = {
    ...rest,
    fill: primaryFill
  };
  const iconContext = useIconContext();
  const isRtlFlip = Boolean((options === null || options === void 0 ? void 0 : options.flipInRtl) && (iconContext === null || iconContext === void 0 ? void 0 : iconContext.textDirection) === "rtl");
  if (title) {
    state["aria-label"] = title;
  }
  if (!state["aria-label"] && !state["aria-labelledby"]) {
    state["aria-hidden"] = true;
  } else {
    state["role"] = "img";
  }
  state[DATA_FUI_ICON] = "";
  return { state, isRtlFlip };
};

// node_modules/@fluentui/react-icons/lib/utils/useIconState.js
var useIconState = (props, options) => {
  const styles = useStyles();
  const { state, isRtlFlip } = useBaseIconState(props, options);
  state.className = mergeClasses(styles.root, isRtlFlip && styles.rtl, state.className);
  return state;
};

// node_modules/@fluentui/react-icons/lib/utils/createFluentIcon.styles.js
var useRootStyles = __styles2({
  root: {
    B8gzw0y: "f1dd5bof"
  }
}, {
  m: [["@media (forced-colors: active){.f1dd5bof{forced-color-adjust:auto;}}", {
    m: "(forced-colors: active)"
  }]]
});

// node_modules/@fluentui/react-icons/lib/core/svg.js
var React3 = __toESM(require_react(), 1);
var URL_REF = "url(#";
var renderSvgNode = (node, key, prefix) => {
  const [tag, attrs, ...children] = node;
  let scoped = attrs;
  if (prefix && attrs) {
    const next = {};
    for (const attrName in attrs) {
      const attrValue = attrs[attrName];
      if (typeof attrValue !== "string") {
        next[attrName] = attrValue;
      } else if (attrName === "id") {
        next[attrName] = prefix + attrValue;
      } else {
        const refAt = attrValue.indexOf(URL_REF);
        next[attrName] = refAt < 0 ? attrValue : attrValue.slice(0, refAt + URL_REF.length) + prefix + attrValue.slice(refAt + URL_REF.length);
      }
    }
    scoped = next;
  }
  return React3.createElement(tag, { ...scoped, key }, ...children.map((child, idx) => renderSvgNode(child, idx, prefix)));
};
var computeViewBox = (width) => width === "1em" ? "20" : width;
var precomputeColorChildren = (pathsOrSvg, options, prefix) => typeof pathsOrSvg !== "string" && ((options === null || options === void 0 ? void 0 : options.color) || Array.isArray(pathsOrSvg[0])) ? pathsOrSvg.map((node, i) => renderSvgNode(node, i, prefix)) : void 0;
var noColorChildren = () => void 0;
var createColorChildrenResolver = (pathsOrSvg, options) => {
  const colorChildren = precomputeColorChildren(pathsOrSvg, options);
  if (!colorChildren) {
    return noColorChildren;
  }
  return function useColorChildren(idPrefix) {
    return React3.useMemo(() => idPrefix ? precomputeColorChildren(pathsOrSvg, options, idPrefix) : colorChildren, [idPrefix]);
  };
};
var renderSvgBody = (state, pathsOrSvg, colorChildren) => {
  if (typeof pathsOrSvg === "string") {
    return React3.createElement("svg", { ...state, dangerouslySetInnerHTML: { __html: pathsOrSvg } });
  }
  if (colorChildren) {
    return React3.createElement("svg", state, ...colorChildren);
  }
  return React3.createElement("svg", state, ...pathsOrSvg.map((d) => React3.createElement("path", { d, fill: state.fill })));
};

// node_modules/@fluentui/react-icons/lib/utils/createFluentIcon.js
var createFluentIcon = (displayName, width, pathsOrSvg, options) => {
  const viewBoxWidth = computeViewBox(width);
  const useColorChildren = createColorChildrenResolver(pathsOrSvg, options);
  const Icon = React4.forwardRef((props, ref) => {
    const styles = useRootStyles();
    const iconState = useIconState(props, { flipInRtl: options === null || options === void 0 ? void 0 : options.flipInRtl });
    const colorChildren = useColorChildren(props.idPrefix);
    const state = {
      ...iconState,
      className: mergeClasses(iconClassName, iconState.className, styles.root),
      ref,
      width,
      height: width,
      viewBox: `0 0 ${viewBoxWidth} ${viewBoxWidth}`,
      xmlns: "http://www.w3.org/2000/svg"
    };
    return renderSvgBody(state, pathsOrSvg, colorChildren);
  });
  Icon.displayName = displayName;
  return Icon;
};

// node_modules/@fluentui/react-icons/lib/icons/chunk-0.js
var CommentRegular = /* @__PURE__ */ createFluentIcon("CommentRegular", "1em", ["M10.48 13.84h4.92c.9 0 1.6-.71 1.6-1.56V5.57C17 4.7 16.3 4 15.4 4H4.6C3.7 4 3 4.71 3 5.57v6.7c0 .86.7 1.57 1.6 1.57h1.6V17zM6.8 17.8a1 1 0 0 1-1.4-.2 1 1 0 0 1-.2-.59v-2.17h-.6A2.6 2.6 0 0 1 2 12.28V5.57A2.6 2.6 0 0 1 4.6 3h10.8C16.84 3 18 4.15 18 5.57v6.7a2.6 2.6 0 0 1-2.6 2.57h-4.59z"], { flipInRtl: true });
var CommentEditRegular = /* @__PURE__ */ createFluentIcon("CommentEditRegular", "1em", ["M17 8.13V5.57C17 4.7 16.3 4 15.4 4H4.6C3.7 4 3 4.71 3 5.57v6.7c0 .86.7 1.57 1.6 1.57h1.6V17l2.17-1.6-.31 1.25-.05.26-1.21.9a1 1 0 0 1-1.4-.2 1 1 0 0 1-.2-.6v-2.17h-.6A2.6 2.6 0 0 1 2 12.28V5.57A2.6 2.6 0 0 1 4.6 3h10.8C16.84 3 18 4.15 18 5.57v3.12q-.46-.38-1-.56m-2.2 1.42-4.82 4.83a2 2 0 0 0-.58 1.02l-.37 1.5a.9.9 0 0 0 1.07 1.07l1.5-.37q.6-.16 1.02-.58l4.83-4.83a1.87 1.87 0 1 0-2.64-2.64"], { flipInRtl: true });
var SearchRegular = /* @__PURE__ */ createFluentIcon("SearchRegular", "1em", ["M13.73 14.44a6.5 6.5 0 1 1 .7-.7l3.42 3.4a.5.5 0 0 1-.63.77l-.07-.06zm-.71-.71A5.5 5.5 0 0 0 15 9.5a5.5 5.5 0 1 0-1.98 4.23"]);
var TableRegular = /* @__PURE__ */ createFluentIcon("TableRegular", "1em", ["M17 5.5A2.5 2.5 0 0 0 14.5 3h-9A2.5 2.5 0 0 0 3 5.5v9A2.5 2.5 0 0 0 5.5 17h9a2.5 2.5 0 0 0 2.5-2.5zm-13 9V13h3v3H5.36A1.5 1.5 0 0 1 4 14.5m8-1.5v3H8v-3zm2.5 3H13v-3h3v1.64A1.5 1.5 0 0 1 14.5 16M12 8v4H8V8zm1 0h3v4h-3zm-1-4v3H8V4zm1 0h1.64A1.5 1.5 0 0 1 16 5.5V7h-3zM7 4v3H4V5.36A1.5 1.5 0 0 1 5.5 4zm0 4v4H4V8z"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-3.js
var DocumentRegular = /* @__PURE__ */ createFluentIcon("DocumentRegular", "1em", ["M6 2a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V7.41c0-.4-.16-.78-.44-1.06l-3.91-3.91A1.5 1.5 0 0 0 10.59 2zM5 4a1 1 0 0 1 1-1h4v3.5c0 .83.67 1.5 1.5 1.5H15v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zm9.8 3h-3.3a.5.5 0 0 1-.5-.5V3.2z"]);
var DocumentAddRegular = /* @__PURE__ */ createFluentIcon("DocumentAddRegular", "1em", ["M6 2a2 2 0 0 0-2 2v5.2q.49-.13 1-.18V4a1 1 0 0 1 1-1h4v3.5c0 .83.67 1.5 1.5 1.5H15v8a1 1 0 0 1-1 1h-3.6q-.27.54-.66 1H14a2 2 0 0 0 2-2V7.41c0-.4-.16-.78-.44-1.06l-3.91-3.91A1.5 1.5 0 0 0 10.59 2zm8.8 5h-3.3a.5.5 0 0 1-.5-.5V3.2zM10 14.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0m-4-2a.5.5 0 0 0-1 0V14H3.5a.5.5 0 0 0 0 1H5v1.5a.5.5 0 0 0 1 0V15h1.5a.5.5 0 0 0 0-1H6z"]);
var DocumentCheckmarkRegular = /* @__PURE__ */ createFluentIcon("DocumentCheckmarkRegular", "1em", ["M6 2a2 2 0 0 0-2 2v5.2q.49-.13 1-.18V4a1 1 0 0 1 1-1h4v3.5c0 .83.67 1.5 1.5 1.5H15v8a1 1 0 0 1-1 1h-3.6q-.27.54-.66 1H14a2 2 0 0 0 2-2V7.41c0-.4-.16-.78-.44-1.06l-3.91-3.91A1.5 1.5 0 0 0 10.59 2zm8.8 5h-3.3a.5.5 0 0 1-.5-.5V3.2zM10 14.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0m-2.15-1.85a.5.5 0 0 0-.7 0L4.5 15.29l-.65-.64a.5.5 0 0 0-.7.7l1 1c.2.2.5.2.7 0l3-3a.5.5 0 0 0 0-.7"]);
var DocumentOnePageRegular = /* @__PURE__ */ createFluentIcon("DocumentOnePageRegular", "1em", ["M6 2h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4c0-1.1.9-2 2-2m0 1a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1zm7 3.5a.5.5 0 0 1-.41.5H7.5a.5.5 0 0 1-.09-1h5.09c.28 0 .5.22.5.5m0 3.5a.5.5 0 0 1-.41.5H7.5a.5.5 0 0 1-.09-1h5.09c.28 0 .5.22.5.5m0 3.5a.5.5 0 0 1-.41.5H7.5a.5.5 0 0 1-.09-1h5.09c.28 0 .5.22.5.5"]);
var DocumentPdfRegular = /* @__PURE__ */ createFluentIcon("DocumentPdfRegular", "1em", ["M3 12a2 2 0 1 1 0 4H2v1.5a.5.5 0 0 1-1 0v-5c0-.28.22-.5.5-.5zm-1 3h1a1 1 0 1 0 0-2H2zm6-3a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H6.5a.5.5 0 0 1-.5-.5v-5c0-.28.22-.5.5-.5zm-1 5h1a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1H7zm7.1-4.99a.5.5 0 0 1 0 .98L14 13h-2v1.5h1.5a.5.5 0 0 1 0 1H12v2a.5.5 0 0 1-1 0v-5c0-.28.22-.5.5-.5H14zM10.6 2c.4 0 .78.16 1.06.44l3.91 3.91c.28.28.44.67.44 1.06V16a2 2 0 0 1-2 2h-1.09q.09-.23.09-.5V17h1a1 1 0 0 0 1-1v-2.39a1.5 1.5 0 0 0 0-2.23V8h-3.5A1.5 1.5 0 0 1 10 6.5V3H6a1 1 0 0 0-1 1v7.63a3 3 0 0 0-1-.52V4c0-1.1.9-2 2-2zM11 6.5c0 .28.22.5.5.5h3.3L11 3.2z"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-4.js
var CutRegular = /* @__PURE__ */ createFluentIcon("CutRegular", "1em", ["M5.92 2.23a.5.5 0 0 0-.84.54L9.4 9.43l-1.92 2.96a3 3 0 1 0 .78.64L10 10.35l1.74 2.68a3 3 0 1 0 .78-.64zM14 17a2 2 0 1 1 0-4 2 2 0 0 1 0 4M4 15a2 2 0 1 1 4 0 2 2 0 0 1-4 0m7.2-6.49-.6-.92 3.48-5.36a.5.5 0 0 1 .84.54z"]);
var SettingsRegular = /* @__PURE__ */ createFluentIcon("SettingsRegular", "1em", ["M1.91 7.38A8.5 8.5 0 0 1 3.7 4.3a.5.5 0 0 1 .54-.13l1.92.68a1 1 0 0 0 1.32-.76l.36-2a.5.5 0 0 1 .4-.4 9 9 0 0 1 3.55 0q.32.08.38.4l.37 2a1 1 0 0 0 1.32.76l1.92-.68a.5.5 0 0 1 .54.13 8.5 8.5 0 0 1 1.78 3.08q.08.31-.15.54l-1.56 1.32a1 1 0 0 0 0 1.52l1.56 1.32a.5.5 0 0 1 .15.54 8.5 8.5 0 0 1-1.78 3.08.5.5 0 0 1-.54.13l-1.92-.68a1 1 0 0 0-1.32.76l-.37 2a.5.5 0 0 1-.38.4 8.5 8.5 0 0 1-3.56 0 .5.5 0 0 1-.39-.4l-.36-2a1 1 0 0 0-1.32-.76l-1.92.68a.5.5 0 0 1-.54-.13 8.5 8.5 0 0 1-1.78-3.08.5.5 0 0 1 .15-.54l1.56-1.32a1 1 0 0 0 0-1.52L2.06 7.92a.5.5 0 0 1-.15-.54m1.06 0 1.3 1.1a2 2 0 0 1 0 3.04l-1.3 1.1q.45 1.19 1.25 2.16l1.6-.58a2 2 0 0 1 2.63 1.53l.3 1.67a8 8 0 0 0 2.5 0l.3-1.67a2 2 0 0 1 2.64-1.53l1.6.58a8 8 0 0 0 1.24-2.16l-1.3-1.1a2 2 0 0 1 0-3.04l1.3-1.1a8 8 0 0 0-1.25-2.16l-1.6.58a2 2 0 0 1-2.63-1.53l-.3-1.67a8 8 0 0 0-2.5 0l-.3 1.67A2 2 0 0 1 5.81 5.8l-1.6-.58a8 8 0 0 0-1.24 2.16M7.5 10a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0m1 0a1.5 1.5 0 1 0 3 0 1.5 1.5 0 0 0-3 0"]);
var ShareRegular = /* @__PURE__ */ createFluentIcon("ShareRegular", "1em", ["M9.5 3a.5.5 0 0 1 0 1H6a2 2 0 0 0-2 2v8c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2v-1.5a.5.5 0 0 1 1 0V14a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm3.8-.96a.5.5 0 0 1 .53.09l5 4.5a.5.5 0 0 1 0 .74l-5 4.5a.5.5 0 0 1-.83-.37V9.34c-1.4.13-2.67.78-3.7 1.6a10 10 0 0 0-2.2 2.5l-.15.28A.5.5 0 0 1 6 13.5c0-2.05.38-4.28 1.52-6.02A6.6 6.6 0 0 1 13 4.5V2.43a.5.5 0 0 1 .3-.39M14 5a.5.5 0 0 1-.5.5c-2.59 0-4.18 1.05-5.14 2.52a9 9 0 0 0-1.25 3.69 11 11 0 0 1 1.56-1.54 7.8 7.8 0 0 1 4.83-1.85c.28 0 .5.22.5.5v1.56L17.75 7 14 3.62z"]);
var SlideLayoutRegular = /* @__PURE__ */ createFluentIcon("SlideLayoutRegular", "1em", ["M5.5 14A1.5 1.5 0 0 1 4 12.5v-5C4 6.67 4.67 6 5.5 6h9c.83 0 1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5zm0-7a.5.5 0 0 0-.5.5V9h10V7.5a.5.5 0 0 0-.5-.5zM7 10H5v2.5c0 .28.22.5.5.5H7zm1 3h6.5a.5.5 0 0 0 .5-.5V10H8zM2 6.5A2.5 2.5 0 0 1 4.5 4h11A2.5 2.5 0 0 1 18 6.5v7a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 2 13.5zM4.5 5C3.67 5 3 5.67 3 6.5v7c0 .83.67 1.5 1.5 1.5h11c.83 0 1.5-.67 1.5-1.5v-7c0-.83-.67-1.5-1.5-1.5z"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-5.js
var ColorFillRegular = /* @__PURE__ */ createFluentIcon("ColorFillRegular", "1em", ["M4.34 12H4a2 2 0 0 0-2 2v2c0 1.1.9 2 2 2h12a2 2 0 0 0 2-2v-2a2 2 0 0 0-.56-1.39q-.12.61-.47 1.16L17 14v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1h1.34zm10.04-2.83-.22.26q-.2.24-.46.64c-.31.5-.7 1.23-.7 1.93 0 1 .67 2 1.75 2s1.75-1 1.75-2c0-.7-.39-1.44-.7-1.93l-.46-.64-.21-.25-.02-.02a.5.5 0 0 0-.36-.16.5.5 0 0 0-.37.17m.37 1.14.2.3c.31.47.55 1 .55 1.39q-.01.47-.25.75a.6.6 0 0 1-.5.25.6.6 0 0 1-.5-.25A1.2 1.2 0 0 1 14 12c0-.4.24-.92.55-1.4zM8.5 1a.5.5 0 0 0-.5.5v1.56a2 2 0 0 0-.8.49L3.66 7.09a2 2 0 0 0 0 2.82l2.83 2.83a2 2 0 0 0 2.83 0l3.54-3.53a2 2 0 0 0 0-2.83l-2.83-2.83A2 2 0 0 0 9 3V1.5a.5.5 0 0 0-.5-.5M8 4.18V5.5a.5.5 0 0 0 1 0V4.04a1 1 0 0 1 .32.22l2.83 2.83a1 1 0 0 1 .25.41H4.66l3.25-3.24zM4.37 9.2a1 1 0 0 1-.3-.71h8.08l-3.54 3.54a1 1 0 0 1-1.41 0zm10-.04"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-6.js
var PaintBrushRegular = /* @__PURE__ */ createFluentIcon("PaintBrushRegular", "1em", ["M5.5 2a.5.5 0 0 0-.5.5V11c0 1.1.9 2 2 2h1v3a2 2 0 1 0 4 0v-3h1a2 2 0 0 0 2-2V2.5a.5.5 0 0 0-.5-.5zm.5 8h8v1a1 1 0 0 1-1 1h-1.5a.5.5 0 0 0-.5.5V16a1 1 0 1 1-2 0v-3.5a.5.5 0 0 0-.5-.5H7a1 1 0 0 1-1-1zm8-1H6V3h4v1.5a.5.5 0 0 0 1 0V3h1v2.5a.5.5 0 0 0 1 0V3h1z"]);
var PaintBucketRegular = /* @__PURE__ */ createFluentIcon("PaintBucketRegular", "1em", ["M9 2.5a.5.5 0 0 0-1 0V4q-.31.1-.56.35L2.35 9.44a1.5 1.5 0 0 0 0 2.12L6.7 15.9a1.5 1.5 0 0 0 2.12 0l5.09-5.09a1.5 1.5 0 0 0 0-2.12L9.56 4.35A2 2 0 0 0 9 4zM8 5.2v1.3a.5.5 0 0 0 1 0V5.2l4.19 4.2a.5.5 0 0 1 .08.6H3.2zm-.6 9.99L3.2 11h9.1l-4.2 4.19a.5.5 0 0 1-.7 0m8.62-3.8a.6.6 0 0 0-1.04 0l-1.65 2.83a2.51 2.51 0 1 0 4.34 0zm-1.82 3.34 1.3-2.24 1.3 2.24a1.51 1.51 0 1 1-2.6 0"]);
var PersonRegular = /* @__PURE__ */ createFluentIcon("PersonRegular", "1em", ["M10 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8M7 6a3 3 0 1 1 6 0 3 3 0 0 1-6 0m-2 5a2 2 0 0 0-2 2c0 1.7.83 2.97 2.13 3.8A9 9 0 0 0 10 18c1.85 0 3.58-.39 4.87-1.2A4.4 4.4 0 0 0 17 13a2 2 0 0 0-2-2zm-1 2a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1c0 1.3-.62 2.28-1.67 2.95A8 8 0 0 1 10 17a8 8 0 0 1-4.33-1.05A3.4 3.4 0 0 1 4 13"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-8.js
var TargetRegular = /* @__PURE__ */ createFluentIcon("TargetRegular", "1em", ["M10 11.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M5 10a5 5 0 1 1 10 0 5 5 0 0 1-10 0m5-4a4 4 0 1 0 0 8 4 4 0 0 0 0-8m-8 4a8 8 0 1 1 16 0 8 8 0 0 1-16 0m8-7a7 7 0 1 0 0 14 7 7 0 0 0 0-14"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-10.js
var CopyRegular = /* @__PURE__ */ createFluentIcon("CopyRegular", "1em", ["M7 7H5a2 2 0 0 0-2 2v6c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2h1a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3h2zm8-5a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3zm-4 1a2 2 0 0 0-2 2v6c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z"]);
var OpenRegular = /* @__PURE__ */ createFluentIcon("OpenRegular", "1em", ["M6 4a2 2 0 0 0-2 2v8c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2v-2.5a.5.5 0 0 1 1 0V14a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h2.5a.5.5 0 0 1 0 1zm5-.5c0-.28.22-.5.5-.5h5c.28 0 .5.22.5.5v5a.5.5 0 0 1-1 0V4.7l-4.15 4.15a.5.5 0 0 1-.7-.7L15.29 4H11.5a.5.5 0 0 1-.5-.5"]);
var OpenFolderRegular = /* @__PURE__ */ createFluentIcon("OpenFolderRegular", "1em", ["M6 3a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h4.5a.5.5 0 0 0 0-1H6a2 2 0 0 1-2-2V6c0-1.1.9-2 2-2h8a2 2 0 0 1 2 2v2.5a.5.5 0 0 0 1 0V6a3 3 0 0 0-3-3zm2.15 5.15A.5.5 0 0 1 8.5 8h4.99a.5.5 0 0 1 0 1H9.7l6.15 6.15a.5.5 0 0 1-.7.7L9 9.71v3.79a.5.5 0 1 1-1 0v-5a.5.5 0 0 1 .15-.35"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-11.js
var SaveRegular = /* @__PURE__ */ createFluentIcon("SaveRegular", "1em", ["M3 5c0-1.1.9-2 2-2h8.38a2 2 0 0 1 1.41.59l1.62 1.62A2 2 0 0 1 17 6.62V15a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1v-4.5c0-.83.67-1.5 1.5-1.5h7c.83 0 1.5.67 1.5 1.5V16a1 1 0 0 0 1-1V6.62a1 1 0 0 0-.3-.7L14.1 4.28a1 1 0 0 0-.71-.29H13v2.5c0 .83-.67 1.5-1.5 1.5h-4A1.5 1.5 0 0 1 6 6.5V4zm2 0v2.5c0 .28.22.5.5.5h4a.5.5 0 0 0 .5-.5V4zm7 12v-4.5a.5.5 0 0 0-.5-.5h-7a.5.5 0 0 0-.5.5V16z"]);
var StarRegular = /* @__PURE__ */ createFluentIcon("StarRegular", "1em", ["M9.1 2.9a1 1 0 0 1 1.8 0l1.93 3.91 4.31.63a1 1 0 0 1 .56 1.7l-3.12 3.05.73 4.3a1 1 0 0 1-1.45 1.05L10 15.51l-3.86 2.03a1 1 0 0 1-1.45-1.05l.74-4.3L2.3 9.14a1 1 0 0 1 .56-1.7l4.31-.63zm.9.44L8.07 7.25a1 1 0 0 1-.75.55L3 8.43l3.12 3.04a1 1 0 0 1 .3.89l-.75 4.3 3.87-2.03a1 1 0 0 1 .93 0l3.86 2.03-.74-4.3a1 1 0 0 1 .29-.89L17 8.43l-4.32-.63a1 1 0 0 1-.75-.55z"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-12.js
var InfoRegular = /* @__PURE__ */ createFluentIcon("InfoRegular", "1em", ["M10.5 8.91a.5.5 0 0 0-1 .09v4.6a.5.5 0 0 0 1-.1V8.91m.3-2.16a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0M18 10a8 8 0 1 0-16 0 8 8 0 0 0 16 0M3 10a7 7 0 1 1 14 0 7 7 0 0 1-14 0"]);
var LinkRegular = /* @__PURE__ */ createFluentIcon("LinkRegular", "1em", ["M8 6a.5.5 0 0 1 .09 1H6a3 3 0 0 0-.2 6H8a.5.5 0 0 1 .09 1H6a4 4 0 0 1-.22-8H8m6 0a4 4 0 0 1 .22 8H12a.5.5 0 0 1-.09-1H14a3 3 0 0 0 .2-6H12a.5.5 0 0 1-.09-1H14M6 9.5h8a.5.5 0 0 1 .09 1H6a.5.5 0 0 1-.09-1zh8z"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-13.js
var AddFilled = /* @__PURE__ */ createFluentIcon("AddFilled", "1em", ["M10 2.25c.41 0 .75.34.75.75v6.25H17a.75.75 0 0 1 0 1.5h-6.25V17a.75.75 0 0 1-1.5 0v-6.25H3a.75.75 0 0 1 0-1.5h6.25V3c0-.41.34-.75.75-.75"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-14.js
var ImageRegular = /* @__PURE__ */ createFluentIcon("ImageRegular", "1em", ["M14 7.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0m-1 0a.5.5 0 1 0-1 0 .5.5 0 0 0 1 0M3 6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zm3-2a2 2 0 0 0-2 2v8q0 .56.28 1.02l4.67-4.59a1.5 1.5 0 0 1 2.1 0l4.67 4.59Q16 14.56 16 14V6a2 2 0 0 0-2-2zm0 12h8a2 2 0 0 0 1.01-.27l-4.66-4.58a.5.5 0 0 0-.7 0l-4.66 4.58A2 2 0 0 0 6 16"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-15.js
var EyeRegular = /* @__PURE__ */ createFluentIcon("EyeRegular", "1em", ["M3.26 11.6A7 7 0 0 1 10 6c3.2 0 6.06 2.33 6.74 5.6a.5.5 0 0 0 .98-.2A8 8 0 0 0 10 5a8 8 0 0 0-7.72 6.4.5.5 0 0 0 .98.2M10 8a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7m-2.5 3.5a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-16.js
var FontDecreaseRegular = /* @__PURE__ */ createFluentIcon("FontDecreaseRegular", "1em", ["M13.15 2.15c.2-.2.5-.2.7 0l1.65 1.64 1.65-1.64a.5.5 0 1 1 .7.7l-2 2a.5.5 0 0 1-.7 0l-2-2a.5.5 0 0 1 0-.7M10 4c.2 0 .39.12.46.31l4.5 11a.5.5 0 1 1-.92.38l-1.54-3.76V12h-5v-.07L5.96 15.7a.5.5 0 1 1-.92-.38l4.5-11A.5.5 0 0 1 10 4m-2.12 7h4.24L10 5.82z"]);
var FontIncreaseRegular = /* @__PURE__ */ createFluentIcon("FontIncreaseRegular", "1em", ["M13.85 4.85a.5.5 0 0 1-.7-.7l2-2c.2-.2.5-.2.7 0l2 2a.5.5 0 0 1-.7.7L15.5 3.21zM10 4a.5.5 0 0 0-.46.31l-4.5 11a.5.5 0 1 0 .92.38l1.54-3.76V12h5v-.07l1.54 3.76a.5.5 0 1 0 .92-.38l-4.5-11A.5.5 0 0 0 10 4m0 1.82L12.12 11H7.88z"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-17.js
var EditRegular = /* @__PURE__ */ createFluentIcon("EditRegular", "1em", ["M17.18 2.93a2.97 2.97 0 0 0-4.26-.06l-9.37 9.38q-.5.5-.66 1.2l-.88 3.94a.5.5 0 0 0 .6.6l3.93-.87c.46-.1.9-.34 1.23-.68l9.36-9.36a2.97 2.97 0 0 0 .05-4.15m-3.55.65a1.97 1.97 0 1 1 2.8 2.8l-.68.66-2.8-2.79zm-1.38 1.38 2.8 2.8-7.99 7.97q-.31.31-.74.41l-3.16.7.7-3.18q.1-.41.4-.7z"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-18.js
var CloudRegular = /* @__PURE__ */ createFluentIcon("CloudRegular", "1em", ["M10 4c2.82 0 4.41 1.92 4.65 4.25h.07A3.33 3.33 0 0 1 18 11.62 3.33 3.33 0 0 1 14.72 15H5.28A3.33 3.33 0 0 1 2 11.62c0-1.8 1.37-3.27 3.1-3.37h.25C5.6 5.9 7.18 4 10 4m0 1C7.89 5 6.55 6.32 6.35 8.35a1 1 0 0 1-1 .9h-.07A2.33 2.33 0 0 0 3 11.62 2.33 2.33 0 0 0 5.28 14h9.44A2.33 2.33 0 0 0 17 11.62a2.33 2.33 0 0 0-2.28-2.37h-.07a1 1 0 0 1-1-.9C13.45 6.32 12.11 5 10 5"]);
var HighlightFilled = /* @__PURE__ */ createFluentIcon("HighlightFilled", "1em", ["M4.5 2C3.67 2 3 2.67 3 3.5v3C3 7.33 3.67 8 4.5 8h11c.83 0 1.5-.67 1.5-1.5v-3c0-.83-.67-1.5-1.5-1.5zM6 11a2 2 0 0 1-2-2h12a2 2 0 0 1-2 2zm0 1h8v1.07a2 2 0 0 1-1.1 1.8l-6.18 3.08A.5.5 0 0 1 6 17.5z"]);
var HistoryRegular = /* @__PURE__ */ createFluentIcon("HistoryRegular", "1em", ["M10 4a6 6 0 1 1-5.98 5.54.5.5 0 1 0-1-.08L3 10a7 7 0 1 0 2-4.9V3.5a.5.5 0 0 0-1 0v3c0 .28.22.5.5.5h3a.5.5 0 0 0 0-1H5.53c1.1-1.23 2.7-2 4.47-2m0 2.5a.5.5 0 0 0-1 0v4c0 .28.22.5.5.5h3a.5.5 0 0 0 0-1H10z"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-20.js
var ZoomInRegular = /* @__PURE__ */ createFluentIcon("ZoomInRegular", "1em", ["M8.5 5.5c.28 0 .5.22.5.5v2h2a.5.5 0 0 1 0 1H9v2a.5.5 0 0 1-1 0V9H6a.5.5 0 0 1 0-1h2V6c0-.28.22-.5.5-.5m0-3.5a6.5 6.5 0 0 1 4.94 10.73l3.41 3.42a.5.5 0 0 1-.63.76l-.07-.06-3.42-3.41A6.5 6.5 0 1 1 8.5 2m0 1a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11"]);
var ZoomOutRegular = /* @__PURE__ */ createFluentIcon("ZoomOutRegular", "1em", ["M11 8a.5.5 0 0 1 0 1H6a.5.5 0 0 1 0-1zM8.5 2a6.5 6.5 0 0 1 4.94 10.73l3.41 3.42a.5.5 0 0 1-.63.76l-.07-.06-3.42-3.41A6.5 6.5 0 1 1 8.5 2m0 1a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-21.js
var ArrowExportRegular = /* @__PURE__ */ createFluentIcon("ArrowExportRegular", "1em", ["M2.5 4c.28 0 .5.22.5.5v11a.5.5 0 0 1-1 0v-11c0-.28.22-.5.5-.5M5 10c0-.28.22-.5.5-.5h10.8l-3.15-3.15a.5.5 0 0 1 .7-.7l4 4a.5.5 0 0 1 0 .7l-4 4a.5.5 0 0 1-.7-.7l3.14-3.15H5.5A.5.5 0 0 1 5 10"], { flipInRtl: true });
var ArrowLeftRegular = /* @__PURE__ */ createFluentIcon("ArrowLeftRegular", "1em", ["M9.16 16.87a.5.5 0 1 0 .67-.74L3.67 10.5H17.5a.5.5 0 0 0 0-1H3.67l6.16-5.63a.5.5 0 0 0-.67-.74L2.24 9.44a.75.75 0 0 0 0 1.11z"]);
var ArrowMaximizeRegular = /* @__PURE__ */ createFluentIcon("ArrowMaximizeRegular", "1em", ["M15.5 4c.28 0 .5.22.5.5v6a.5.5 0 0 1-1 0V5.7L5.7 15h4.8a.5.5 0 0 1 0 1h-6a.5.5 0 0 1-.5-.5v-6a.5.5 0 0 1 1 0v4.8L14.3 5H9.5a.5.5 0 0 1 0-1z"]);
var ArrowRedoRegular = /* @__PURE__ */ createFluentIcon("ArrowRedoRegular", "1em", ["M15 2.5a.5.5 0 0 1 1 0v4.9a.6.6 0 0 1-.6.6h-4.9a.5.5 0 0 1 0-1h3.6l-3.48-3.02a4 4 0 1 0-5.24 6.04l8.17 7.1a.5.5 0 1 1-.66.76l-8.17-7.1a5 5 0 1 1 6.56-7.55L15 6.46z"], { flipInRtl: true });
var ArrowRightRegular = /* @__PURE__ */ createFluentIcon("ArrowRightRegular", "1em", ["M10.84 3.13a.5.5 0 0 0-.68.74l6.17 5.63H2.5a.5.5 0 0 0 0 1h13.83l-6.17 5.63a.5.5 0 0 0 .68.74l6.91-6.32a.75.75 0 0 0 0-1.1z"]);
var ArrowSortRegular = /* @__PURE__ */ createFluentIcon("ArrowSortRegular", "1em", ["M2.35 7.35 5 4.71V16.5a.5.5 0 0 0 1 0V4.7l2.65 2.65a.5.5 0 0 0 .7-.7l-3.49-3.5A.5.5 0 0 0 5.5 3a.5.5 0 0 0-.39.18L1.65 6.65a.5.5 0 1 0 .7.7m15.3 5.3L15 15.29V3.5a.5.5 0 0 0-1 0v11.8l-2.65-2.65a.5.5 0 0 0-.7.7l3.49 3.5a.5.5 0 0 0 .36.15.5.5 0 0 0 .39-.18l3.46-3.47a.5.5 0 1 0-.7-.7"]);
var ArrowUndoRegular = /* @__PURE__ */ createFluentIcon("ArrowUndoRegular", "1em", ["M5 2.5a.5.5 0 0 0-1 0v4.9c0 .33.27.6.6.6h4.9a.5.5 0 0 0 0-1H5.9l3.48-3.02a4 4 0 0 1 5.25 6.04l-8.17 7.1a.5.5 0 0 0 .65.76l8.17-7.1a5 5 0 0 0-6.56-7.55L5 6.46z"], { flipInRtl: true });
var ShieldLockRegular = /* @__PURE__ */ createFluentIcon("ShieldLockRegular", "1em", ["M9.72 2.08a.5.5 0 0 1 .56 0q2.9 1.94 6.3 2.43A.5.5 0 0 1 17 5v4.34q-.4-.57-1-.94V5.43a16 16 0 0 1-5.6-2.08L10 3.1l-.4.25A16 16 0 0 1 4 5.43V9.5c0 3.4 1.97 5.86 6 7.46V17a2 2 0 0 0 .24.94l-.06.03a.5.5 0 0 1-.36 0C5.31 16.23 3 13.39 3 9.5V5a.5.5 0 0 1 .43-.5 15 15 0 0 0 6.3-2.42M12.5 12v-1a2 2 0 1 1 4 0v1h.5a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1zm1-1v1h2v-1a1 1 0 1 0-2 0m1.75 4a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-22.js
var TextAlignCenterFilled = /* @__PURE__ */ createFluentIcon("TextAlignCenterFilled", "1em", ["M4 4.25c0-.41.34-.75.75-.75h10.5a.75.75 0 0 1 0 1.5H4.75A.75.75 0 0 1 4 4.25m-2 5c0-.41.34-.75.75-.75h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 9.25m4.75 4.25a.75.75 0 0 0 0 1.5h6.5a.75.75 0 0 0 0-1.5z"]);
var TextAlignJustifyFilled = /* @__PURE__ */ createFluentIcon("TextAlignJustifyFilled", "1em", ["M2 4.25c0-.41.34-.75.75-.75h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 4.25m0 5c0-.41.34-.75.75-.75h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 9.25m.75 4.25a.75.75 0 0 0 0 1.5h14.5a.75.75 0 0 0 0-1.5z"]);
var TextAlignLeftFilled = /* @__PURE__ */ createFluentIcon("TextAlignLeftFilled", "1em", ["M2 4.25c0-.41.34-.75.75-.75h10.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 4.25m0 5c0-.41.34-.75.75-.75h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 9.25m.75 4.25a.75.75 0 0 0 0 1.5h8.5a.75.75 0 0 0 0-1.5z"]);
var TextAlignRightFilled = /* @__PURE__ */ createFluentIcon("TextAlignRightFilled", "1em", ["M6 4.25c0-.41.34-.75.75-.75h10.5a.75.75 0 0 1 0 1.5H6.75A.75.75 0 0 1 6 4.25m-4 5c0-.41.34-.75.75-.75h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 9.25m7.75 4.25a.75.75 0 0 0 0 1.5h7.5a.75.75 0 0 0 0-1.5z"]);
var TextBoldFilled = /* @__PURE__ */ createFluentIcon("TextBoldFilled", "1em", ["M5 4.5C5 3.67 5.67 3 6.5 3h3.88a4.12 4.12 0 0 1 3.44 6.39 4.2 4.2 0 0 1 1.43 3.24A4.36 4.36 0 0 1 10.88 17H6.5A1.5 1.5 0 0 1 5 15.5zM8 6v2.25h2.38a1.13 1.13 0 0 0 0-2.25zm0 5.25V14h2.88c.7 0 1.37-.54 1.37-1.37s-.69-1.38-1.37-1.38z"]);
var TextBulletListFilled = /* @__PURE__ */ createFluentIcon("TextBulletListFilled", "1em", ["M3.25 6a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5M7 4.75c0-.41.34-.75.75-.75h9.5a.75.75 0 0 1 0 1.5h-9.5A.75.75 0 0 1 7 4.75M7.75 9a.75.75 0 0 0 0 1.5h9.5a.75.75 0 0 0 0-1.5zm0 5a.75.75 0 0 0 0 1.5h9.5a.75.75 0 0 0 0-1.5zM4.5 9.75a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0M3.25 16a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5"]);
var TextBulletListTreeRegular = /* @__PURE__ */ createFluentIcon("TextBulletListTreeRegular", "1em", ["M3 5.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2m3-1c0-.28.22-.5.5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m0 5c0-.28.22-.5.5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m4.5 4.5a.5.5 0 0 0 0 1h7a.5.5 0 0 0 0-1zm-2.5.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0m-5-4a1 1 0 1 0 0-2 1 1 0 0 0 0 2"]);
var TextCaseTitleRegular = /* @__PURE__ */ createFluentIcon("TextCaseTitleRegular", "1em", ["M12.5 3.5c.28 0 .5.22.5.5v4.9c.53-.56 1.23-.9 2-.9 1.66 0 3 1.57 3 3.5S16.66 15 15 15c-.77 0-1.47-.34-2-.9v.4a.5.5 0 0 1-1 0V4c0-.28.22-.5.5-.5M15 14c.97 0 2-.97 2-2.5S15.97 9 15 9s-2 .97-2 2.5 1.03 2.5 2 2.5M6.96 3.84a.5.5 0 0 0-.94-.02L3.29 11h-.02v.05l-1.24 3.27a.5.5 0 0 0 .94.36L3.98 12h4.76l.92 2.66a.5.5 0 1 0 .95-.32zM4.36 11l2.1-5.54L8.4 11z"]);
var TextClearFormattingRegular = /* @__PURE__ */ createFluentIcon("TextClearFormattingRegular", "1em", ["M6 2c.2 0 .4.13.47.32l3.5 8.95a.5.5 0 0 1-.94.37L8.01 9H4l-1.04 2.68a.5.5 0 1 1-.94-.36l3.5-9A.5.5 0 0 1 6 2m0 1.88L4.4 8H7.6zM11.5 2c.28 0 .5.22.5.5v3.52a2.5 2.5 0 0 1 2.26-1.3q1.33 0 2.15 1 .82.99.82 2.64l-.01.42-.05-.05a2.5 2.5 0 0 0-1.15-.65 3 3 0 0 0-.53-1.62q-.54-.7-1.48-.7-.9 0-1.47.72-.44.56-.54 1.37v1.03q.08.64.37 1.12L11 11.37V2.5c0-.28.22-.5.5-.5M9.44 16.47a1.5 1.5 0 0 1 0-2.13l4.9-4.9a1.5 1.5 0 0 1 2.13 0l2.1 2.1a1.5 1.5 0 0 1-.01 2.12L14.22 18h2.53a.5.5 0 1 1 0 1h-4.1a1.5 1.5 0 0 1-1.12-.44zm5.61-6.32-3.6 3.6 2.8 2.8 3.6-3.6a.5.5 0 0 0 0-.7l-2.1-2.1a.5.5 0 0 0-.7 0m-1.5 7.1-2.8-2.8-.6.6a.5.5 0 0 0 0 .7l2.1 2.1c.19.2.5.2.7 0z"]);
var TextColorFilled = /* @__PURE__ */ createFluentIcon("TextColorFilled", "1em", ["M15.5 12c.83 0 1.5.67 1.5 1.5v3c0 .83-.67 1.5-1.5 1.5h-11A1.5 1.5 0 0 1 3 16.5v-3c0-.83.67-1.5 1.5-1.5zM10 1.5c.3 0 .58.19.7.47l3 7.5a.75.75 0 0 1-1.4.56L11.5 8h-3l-.8 2.03a.75.75 0 1 1-1.4-.56l3-7.5.05-.1A.8.8 0 0 1 10 1.5m-.9 5h1.8L10 4.27z"]);
var TextFontFilled = /* @__PURE__ */ createFluentIcon("TextFontFilled", "1em", ["M6 2c.31 0 .59.2.7.48l2.27 5.94.05.13.03.1-.79 2.12-.48-1.27H4.22l-.77 2.02a.75.75 0 0 1-1.4-.53l3.25-8.5A.8.8 0 0 1 6 2M4.8 8h2.4L6 4.85zm7.9-2.51a.75.75 0 0 0-1.4 0L7.2 16.5h-.44a.75.75 0 0 0 0 1.5h2.5a.75.75 0 1 0 0-1.5h-.47l.75-2h4.92l.75 2h-.46a.75.75 0 0 0 0 1.5h2.5a.75.75 0 0 0 0-1.5h-.44zm1.2 7.5h-3.8L12 7.9z"]);
var TextIndentDecreaseLtrRegular = /* @__PURE__ */ createFluentIcon("TextIndentDecreaseLtrRegular", "1em", ["M6 4.5c0-.28.22-.5.5-.5h8a.5.5 0 1 1 0 1h-8a.5.5 0 0 1-.5-.5M3.56 7.73a.5.5 0 0 1 .7.7L3.22 9.5l1.06 1.06a.5.5 0 1 1-.7.7l-1.42-1.4a.5.5 0 0 1 0-.71zM6.5 9a.5.5 0 0 0 0 1h11a.5.5 0 1 0 0-1zM6 14.5c0-.28.22-.5.5-.5h6a.5.5 0 1 1 0 1h-6a.5.5 0 0 1-.5-.5"]);
var TextIndentIncreaseLtrRegular = /* @__PURE__ */ createFluentIcon("TextIndentIncreaseLtrRegular", "1em", ["M6 4.5c0-.28.22-.5.5-.5h8a.5.5 0 0 1 0 1h-8a.5.5 0 0 1-.5-.5m0 5c0-.28.22-.5.5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m.5 4.5a.5.5 0 0 0 0 1h6a.5.5 0 0 0 0-1zM2.85 7.73a.5.5 0 1 0-.7.7L3.2 9.5l-1.06 1.06a.5.5 0 1 0 .7.7l1.42-1.4a.5.5 0 0 0 0-.71z"]);
var TextItalicFilled = /* @__PURE__ */ createFluentIcon("TextItalicFilled", "1em", ["M8 3.25c0-.41.34-.75.75-.75h7.5a.75.75 0 0 1 0 1.5h-3.23L8.59 15.5h2.66a.75.75 0 0 1 0 1.5h-7.5a.75.75 0 0 1 0-1.5h3.23L11.41 4H8.75A.75.75 0 0 1 8 3.25"]);
var TextLineSpacingRegular = /* @__PURE__ */ createFluentIcon("TextLineSpacingRegular", "1em", ["M15 3.7v4.8a.5.5 0 0 0 1 0V3.7l1.15 1.15a.5.5 0 0 0 .7-.7l-2-2a.5.5 0 0 0-.7 0l-2 2a.5.5 0 0 0 .7.7zM2 4.5c0-.28.22-.5.5-.5h6a.5.5 0 0 1 0 1h-6a.5.5 0 0 1-.5-.5m0 5c0-.28.22-.5.5-.5h9a.5.5 0 0 1 0 1h-9a.5.5 0 0 1-.5-.5m.5 4.5a.5.5 0 0 0 0 1h6a.5.5 0 0 0 0-1zM15 16.3v-4.8a.5.5 0 0 1 1 0v4.8l1.15-1.15a.5.5 0 0 1 .7.7l-2 2a.5.5 0 0 1-.7 0l-2-2a.5.5 0 0 1 .7-.7z"]);
var TextNumberListLtrFilled = /* @__PURE__ */ createFluentIcon("TextNumberListLtrFilled", "1em", ["M5 1.5a.5.5 0 0 0-.39-.49.5.5 0 0 0-.56.27l-.07.12-.25.35c-.22.28-.54.6-.95.8a.5.5 0 1 0 .44.9q.45-.23.78-.53V5.5a.5.5 0 0 0 1 0zM8.75 4a.75.75 0 1 0 0 1.5h7.5a.75.75 0 0 0 0-1.5zm0 5a.75.75 0 1 0 0 1.5h7.5a.75.75 0 0 0 0-1.5zM8 14.75c0-.41.34-.75.75-.75h7.5a.75.75 0 0 1 0 1.5h-7.5a.75.75 0 0 1-.75-.75m-5.35-7.1a.5.5 0 0 0 .7.7l.05-.04.2-.12C3.76 8.09 4 8 4.3 8q.35 0 .53.15.15.1.16.35a.5.5 0 0 1-.21.44q-.22.17-.62.35l-.14.08c-.32.15-.7.36-1 .7q-.51.51-.53 1.43c0 .28.22.5.5.5h2.5a.5.5 0 0 0 0-1H3.59q.06-.16.17-.27.25-.25.71-.47l.13-.06c.26-.13.58-.29.83-.5.33-.27.57-.65.57-1.2 0-.5-.22-.9-.57-1.15A2 2 0 0 0 4.33 7h-.01a2.5 2.5 0 0 0-1.66.63zm.01-.02-.01.02s.1-.1.01-.02m1.09 7.87c0-.28.22-.5.5-.5.34 0 .53-.1.63-.18q.14-.14.13-.3c-.01-.2-.19-.52-.76-.52-.41 0-.63.1-.72.17l-.1.07a.5.5 0 0 1-.88-.46v-.01l.02-.02.1-.15q.1-.12.3-.27c.28-.18.7-.33 1.28-.33 1.03 0 1.73.67 1.76 1.48.01.37-.12.74-.4 1.02.28.28.41.65.4 1.02-.03.8-.73 1.48-1.76 1.48-.59 0-1-.15-1.28-.33a1.4 1.4 0 0 1-.4-.42l-.01-.01v-.01a.5.5 0 0 1 .87-.48l.1.08c.1.07.3.17.72.17.57 0 .75-.33.76-.52q0-.16-.13-.3c-.1-.08-.29-.18-.63-.18a.5.5 0 0 1-.5-.5m-.32-1.25.02-.03v.01z"]);
var TextParagraphRegular = /* @__PURE__ */ createFluentIcon("TextParagraphRegular", "1em", ["M13.5 8a2.5 2.5 0 0 0 0 5h.5V8zm.5 6h-.5a3.5 3.5 0 1 1 0-7h4a.5.5 0 0 1 0 1H17v9.5a.5.5 0 0 1-1 0V8h-1v9.5a.5.5 0 0 1-1 0zM2.5 5a.5.5 0 0 0 0 1h15a.5.5 0 0 0 0-1zm6.76 4H2.5a.5.5 0 0 0 0 1h6.53q.05-.52.23-1m.5 4H2.5a.5.5 0 0 0 0 1h8.17a5 5 0 0 1-.91-1"]);
var TextStrikethroughFilled = /* @__PURE__ */ createFluentIcon("TextStrikethroughFilled", "1em", ["M6.25 3.7c1-.7 2.33-1.2 3.75-1.2a6.4 6.4 0 0 1 5.1 2.3.75.75 0 0 1-1.2.9A5 5 0 0 0 10 4c-1.08 0-2.12.38-2.88.92C6.33 5.5 6 6.1 6 6.5c0 .78.38 1.29 1.11 1.71q.27.15.59.29H5.16a3.2 3.2 0 0 1-.66-2c0-1.1.8-2.11 1.75-2.8M16.5 10a.75.75 0 0 1 0 1.5h-1.66c.4.52.66 1.18.66 2 0 1.36-.87 2.38-1.91 3.01a7 7 0 0 1-3.59.99 8 8 0 0 1-3-.5 5 5 0 0 1-2.12-1.83.75.75 0 1 1 1.24-.84c.43.65.9 1.05 1.48 1.3.6.25 1.35.37 2.4.37.97 0 2.02-.28 2.8-.76q1.2-.76 1.2-1.74c0-.78-.38-1.29-1.11-1.71a5 5 0 0 0-.59-.29H3.5a.75.75 0 0 1 0-1.5z"]);
var TextSubscriptFilled = /* @__PURE__ */ createFluentIcon("TextSubscriptFilled", "1em", ["M13.78 4.99A.75.75 0 0 0 12.64 4L8.5 8.85 4.35 4A.75.75 0 1 0 3.22 5L7.52 10l-4.3 5.01a.75.75 0 0 0 1.13.98l4.15-4.84 3.85 4.5c.13-.55.38-.99.66-1.34q-.54-.37-.71-1.03L9.49 10zm1.55 7.26c-.3 0-.58.3-.58.61a.75.75 0 0 1-1.5 0 2.12 2.12 0 0 1 3.88-1.17c.42.64.42 1.46-.04 2.24-.23.4-.55.69-.84.92l-.44.32-.06.05-.33.23q-.2.15-.35.3h1.62a.75.75 0 0 1 0 1.5H14a.75.75 0 0 1-.75-.75c0-1.16.69-1.8 1.27-2.25l.37-.26.06-.04.37-.28q.34-.27.48-.5c.21-.36.14-.57.08-.66a.6.6 0 0 0-.55-.26"]);
var TextSuperscriptFilled = /* @__PURE__ */ createFluentIcon("TextSuperscriptFilled", "1em", ["M15.33 3.25c-.3 0-.58.29-.58.61a.75.75 0 0 1-1.5 0 2.12 2.12 0 0 1 3.88-1.17c.42.64.42 1.46-.04 2.24-.23.4-.55.69-.84.92l-.44.32-.06.05-.33.23q-.2.15-.35.3h1.62a.75.75 0 0 1 0 1.5H14a.75.75 0 0 1-.75-.75c0-1.16.69-1.8 1.27-2.25L14.9 5l.06-.04.37-.28q.34-.26.48-.5c.21-.36.14-.57.08-.66a.6.6 0 0 0-.55-.26M9.5 10l2.85-3.33c.13-.56.39-1 .67-1.36a1.8 1.8 0 0 1-.68-.93L8.5 8.85 4.35 4A.75.75 0 1 0 3.22 5L7.52 10l-4.3 5.01a.75.75 0 1 0 1.13.98l4.15-4.84L12.64 16a.75.75 0 1 0 1.14-.98z"]);
var TextUnderlineFilled = /* @__PURE__ */ createFluentIcon("TextUnderlineFilled", "1em", ["M6.5 3.75a.75.75 0 0 0-1.5 0V9c0 1.37.34 2.74 1.16 3.78A4.7 4.7 0 0 0 10 14.5c1.7 0 3-.65 3.84-1.72A6 6 0 0 0 15 9V3.75a.75.75 0 0 0-1.5 0V9a4.6 4.6 0 0 1-.84 2.85C12.13 12.53 11.3 13 10 13c-1.3 0-2.13-.47-2.66-1.15A4.6 4.6 0 0 1 6.5 9zM5.75 15.5a.75.75 0 0 0 0 1.5h8.5a.75.75 0 0 0 0-1.5z"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-24.js
var CheckmarkRegular = /* @__PURE__ */ createFluentIcon("CheckmarkRegular", "1em", ["M3.37 10.17a.5.5 0 0 0-.74.66l4 4.5c.19.22.52.23.72.02l10.5-10.5a.5.5 0 0 0-.7-.7L7.02 14.27z"]);
var ChevronDownRegular = /* @__PURE__ */ createFluentIcon("ChevronDownRegular", "1em", ["M15.85 7.65c.2.2.2.5 0 .7l-5.46 5.49a.55.55 0 0 1-.78 0L4.15 8.35a.5.5 0 1 1 .7-.7L10 12.8l5.15-5.16c.2-.2.5-.2.7 0"]);
var ChevronRightRegular = /* @__PURE__ */ createFluentIcon("ChevronRightRegular", "1em", ["M7.65 4.15c.2-.2.5-.2.7 0l5.49 5.46c.21.22.21.57 0 .78l-5.49 5.47a.5.5 0 0 1-.7-.71L12.8 10 7.65 4.85a.5.5 0 0 1 0-.7"]);
var ChevronUpRegular = /* @__PURE__ */ createFluentIcon("ChevronUpRegular", "1em", ["M4.15 12.35a.5.5 0 0 1 0-.7L9.6 6.16a.55.55 0 0 1 .78 0l5.47 5.49a.5.5 0 0 1-.71.7L10 7.2l-5.15 5.16a.5.5 0 0 1-.7 0"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-25.js
var HomeFilled = /* @__PURE__ */ createFluentIcon("HomeFilled", "1em", ["M11 2.39a1.5 1.5 0 0 0-2 0L3.5 7.33c-.32.28-.5.69-.5 1.12v7.05c0 .83.67 1.5 1.5 1.5h2c.83 0 1.5-.67 1.5-1.5v-4c0-.28.22-.5.5-.5h3c.28 0 .5.22.5.5v4c0 .83.67 1.5 1.5 1.5h2c.83 0 1.5-.67 1.5-1.5V8.45c0-.43-.18-.84-.5-1.12z"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-26.js
var PrintRegular = /* @__PURE__ */ createFluentIcon("PrintRegular", "1em", ["M5 4.5C5 3.67 5.67 3 6.5 3h7c.83 0 1.5.67 1.5 1.5V5h.5A2.5 2.5 0 0 1 18 7.5v5c0 .83-.67 1.5-1.5 1.5H15v1.5c0 .83-.67 1.5-1.5 1.5h-7A1.5 1.5 0 0 1 5 15.5V14H3.5A1.5 1.5 0 0 1 2 12.5v-5A2.5 2.5 0 0 1 4.5 5H5zM6 5h8v-.5a.5.5 0 0 0-.5-.5h-7a.5.5 0 0 0-.5.5zm-1 8v-1.5c0-.83.67-1.5 1.5-1.5h7c.83 0 1.5.67 1.5 1.5V13h1.5a.5.5 0 0 0 .5-.5v-5c0-.83-.67-1.5-1.5-1.5h-11C3.67 6 3 6.67 3 7.5v5c0 .28.22.5.5.5zm1.5-2a.5.5 0 0 0-.5.5v4c0 .28.22.5.5.5h7a.5.5 0 0 0 .5-.5v-4a.5.5 0 0 0-.5-.5z"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-27.js
var BorderAllRegular = /* @__PURE__ */ createFluentIcon("BorderAllRegular", "1em", ["M3 6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zm3-2a2 2 0 0 0-2 2v3.5h5.5V4zm4.5 0v5.5H16V6a2 2 0 0 0-2-2zm5.5 6.5h-5.5V16H14a2 2 0 0 0 2-2zM9.5 16v-5.5H4V14c0 1.1.9 2 2 2z"]);
var ClipboardPasteFilled = /* @__PURE__ */ createFluentIcon("ClipboardPasteFilled", "1em", ["M4.5 4h1.59c.2.58.76 1 1.41 1h3c.65 0 1.2-.42 1.41-1h1.59c.28 0 .5.22.5.5v1a.5.5 0 0 0 1 0v-1c0-.83-.67-1.5-1.5-1.5h-1.59c-.2-.58-.76-1-1.41-1h-3c-.65 0-1.2.42-1.41 1H4.5C3.67 3 3 3.67 3 4.5v12c0 .83.67 1.5 1.5 1.5h3a.5.5 0 0 0 0-1h-3a.5.5 0 0 1-.5-.5v-12c0-.28.22-.5.5-.5m3 0a.5.5 0 0 1 0-1h3a.5.5 0 0 1 0 1zm3 3C9.67 7 9 7.67 9 8.5v8c0 .83.67 1.5 1.5 1.5h5c.83 0 1.5-.67 1.5-1.5v-8c0-.83-.67-1.5-1.5-1.5z"]);
var PeopleRegular = /* @__PURE__ */ createFluentIcon("PeopleRegular", "1em", ["M4.5 6.75a2.25 2.25 0 1 1 4.5 0 2.25 2.25 0 0 1-4.5 0M6.75 3.5a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5m5.69 11.65q.79.33 2.06.35c1.88 0 2.92-.67 3.47-1.43a3 3 0 0 0 .53-1.5v-.07c0-.83-.67-1.5-1.5-1.5h-4.63q.36.44.53 1H17c.28 0 .5.22.5.5v.1l-.04.22q-.05.29-.3.66c-.33.46-1.04 1.02-2.66 1.02q-1.08-.01-1.69-.28-.12.43-.37.93M1.5 13c0-1.1.9-2 2-2H10a2 2 0 0 1 2 2v.08l-.01.18q-.01.17-.08.45c-.08.37-.25.86-.6 1.36-.7 1.01-2.05 1.93-4.56 1.93s-3.87-.92-4.57-1.93a4 4 0 0 1-.68-1.99V13m1 .06v.1l.06.33c.07.27.2.64.45 1C3.49 15.2 4.5 16 6.75 16s3.26-.8 3.74-1.5a3 3 0 0 0 .5-1.42l.01-.02V13a1 1 0 0 0-1-1H3.5a1 1 0 0 0-1 1zM13 7.5a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0M14.5 5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-28.js
var DismissRegular = /* @__PURE__ */ createFluentIcon("DismissRegular", "1em", ["m4.09 4.22.06-.07a.5.5 0 0 1 .63-.06l.07.06L10 9.29l5.15-5.14a.5.5 0 0 1 .63-.06l.07.06c.18.17.2.44.06.63l-.06.07L10.71 10l5.14 5.15c.18.17.2.44.06.63l-.06.07a.5.5 0 0 1-.63.06l-.07-.06L10 10.71l-5.15 5.14a.5.5 0 0 1-.63.06l-.07-.06a.5.5 0 0 1-.06-.63l.06-.07L9.29 10 4.15 4.85a.5.5 0 0 1-.06-.63l.06-.07z"]);
var FolderRegular = /* @__PURE__ */ createFluentIcon("FolderRegular", "1em", ["M4.5 3A2.5 2.5 0 0 0 2 5.5v9A2.5 2.5 0 0 0 4.5 17h11a2.5 2.5 0 0 0 2.5-2.5v-7A2.5 2.5 0 0 0 15.5 5H9.7L8.23 3.51A1.8 1.8 0 0 0 6.98 3zM3 5.5C3 4.67 3.67 4 4.5 4h2.48q.32 0 .53.22L8.8 5.5 7.44 6.85a.5.5 0 0 1-.35.15H3zM3 8h4.09c.4 0 .78-.16 1.06-.44L9.7 6h5.79c.83 0 1.5.67 1.5 1.5v7c0 .83-.67 1.5-1.5 1.5h-11A1.5 1.5 0 0 1 3 14.5z"]);
var SelectAllOnRegular = /* @__PURE__ */ createFluentIcon("SelectAllOnRegular", "1em", ["M12.33 6.62c.2.19.23.5.05.7l-3.5 4a.5.5 0 0 1-.73.03l-2-2a.5.5 0 1 1 .7-.7l1.63 1.62 3.14-3.6a.5.5 0 0 1 .7-.05M3 6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zm3-2a2 2 0 0 0-2 2v6c0 1.1.9 2 2 2h6a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm-.25 12A3 3 0 0 0 8 17h4.5a4.5 4.5 0 0 0 4.5-4.5V8a3 3 0 0 0-1-2.23v6.73a3.5 3.5 0 0 1-3.5 3.5H5.75"]);

// node_modules/@fluentui/react-icons/lib/icons/chunk-29.js
var GridRegular = /* @__PURE__ */ createFluentIcon("GridRegular", "1em", ["M7.5 11c.83 0 1.5.67 1.5 1.5v4c0 .83-.67 1.5-1.5 1.5h-4A1.5 1.5 0 0 1 2 16.5v-4c0-.83.67-1.5 1.5-1.5zm9 0c.83 0 1.5.67 1.5 1.5v4c0 .83-.67 1.5-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-4c0-.83.67-1.5 1.5-1.5zm-9 1h-4a.5.5 0 0 0-.5.5v4c0 .28.22.5.5.5h4a.5.5 0 0 0 .5-.5v-4a.5.5 0 0 0-.5-.5m9 0h-4a.5.5 0 0 0-.5.5v4c0 .28.22.5.5.5h4a.5.5 0 0 0 .5-.5v-4a.5.5 0 0 0-.5-.5m-9-10C8.33 2 9 2.67 9 3.5v4C9 8.33 8.33 9 7.5 9h-4A1.5 1.5 0 0 1 2 7.5v-4C2 2.67 2.67 2 3.5 2zm9 0c.83 0 1.5.67 1.5 1.5v4c0 .83-.67 1.5-1.5 1.5h-4A1.5 1.5 0 0 1 11 7.5v-4c0-.83.67-1.5 1.5-1.5zm-9 1h-4a.5.5 0 0 0-.5.5v4c0 .28.22.5.5.5h4a.5.5 0 0 0 .5-.5v-4a.5.5 0 0 0-.5-.5m9 0h-4a.5.5 0 0 0-.5.5v4c0 .28.22.5.5.5h4a.5.5 0 0 0 .5-.5v-4a.5.5 0 0 0-.5-.5"]);
var QuestionCircleRegular = /* @__PURE__ */ createFluentIcon("QuestionCircleRegular", "1em", ["M10 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16m0 1a7 7 0 1 0 0 14 7 7 0 0 0 0-14m0 10.5a.75.75 0 1 1 0 1.5.75.75 0 0 1 0-1.5m0-8a2.5 2.5 0 0 1 1.65 4.38l-.15.12-.22.17-.09.07-.16.15c-.33.36-.53.85-.53 1.61a.5.5 0 0 1-1 0 3.2 3.2 0 0 1 1.16-2.62l.25-.19.12-.1A1.5 1.5 0 0 0 10 6.5c-.83 0-1.5.67-1.5 1.5a.5.5 0 0 1-1 0A2.5 2.5 0 0 1 10 5.5"]);

// src/components/FluentIcons.tsx
var import_jsx_runtime4 = __toESM(require_jsx_runtime(), 1);
var WordIcons = {
  home: HomeFilled,
  new: AddFilled,
  open: OpenFolderRegular,
  account: PersonRegular,
  options: GridRegular,
  back: ArrowLeftRegular,
  chevronDown: ChevronDownRegular,
  chevronRight: ChevronRightRegular,
  chevronUp: ChevronUpRegular,
  search: SearchRegular,
  paste: ClipboardPasteFilled,
  cut: CutRegular,
  copy: CopyRegular,
  formatPainter: PaintBrushRegular,
  bold: TextBoldFilled,
  italic: TextItalicFilled,
  underline: TextUnderlineFilled,
  strike: TextStrikethroughFilled,
  subscript: TextSubscriptFilled,
  superscript: TextSuperscriptFilled,
  textEffects: TextFontFilled,
  highlight: HighlightFilled,
  shading: PaintBucketRegular,
  fontColor: TextColorFilled,
  borders: BorderAllRegular,
  fontIncrease: FontIncreaseRegular,
  fontDecrease: FontDecreaseRegular,
  textCase: TextCaseTitleRegular,
  clearFormatting: TextClearFormattingRegular,
  bulletList: TextBulletListFilled,
  numberedList: TextNumberListLtrFilled,
  multilevelList: TextBulletListTreeRegular,
  indentDecrease: TextIndentDecreaseLtrRegular,
  indentIncrease: TextIndentIncreaseLtrRegular,
  sort: ArrowSortRegular,
  paragraphMarks: TextParagraphRegular,
  alignLeft: TextAlignLeftFilled,
  alignCenter: TextAlignCenterFilled,
  alignRight: TextAlignRightFilled,
  alignJustify: TextAlignJustifyFilled,
  lineSpacing: TextLineSpacingRegular,
  find: SearchRegular,
  select: SelectAllOnRegular,
  comment: CommentRegular,
  review: CommentEditRegular,
  edit: EditRegular,
  eye: EyeRegular,
  share: ShareRegular,
  save: SaveRegular,
  print: PrintRegular,
  info: InfoRegular,
  exportPdf: DocumentPdfRegular,
  exportImage: ImageRegular,
  export: ArrowExportRegular,
  close: DismissRegular,
  document: DocumentRegular,
  documentAdd: DocumentAddRegular,
  folder: FolderRegular,
  undo: ArrowUndoRegular,
  redo: ArrowRedoRegular,
  help: QuestionCircleRegular,
  focus: TargetRegular,
  zoomIn: ZoomInRegular,
  zoomOut: ZoomOutRegular,
  launcher: ArrowMaximizeRegular,
  openExternal: OpenRegular,
  arrowRight: ArrowRightRegular,
  check: CheckmarkRegular,
  table: TableRegular,
  image: ImageRegular,
  link: LinkRegular,
  history: HistoryRegular,
  cloud: CloudRegular,
  star: StarRegular,
  people: PeopleRegular,
  settings: SettingsRegular,
  protect: ShieldLockRegular,
  inspect: DocumentCheckmarkRegular,
  readingMode: DocumentOnePageRegular,
  printLayout: SlideLayoutRegular,
  colorFill: ColorFillRegular
};
function WordIcon({
  name,
  size = 16,
  className
}) {
  const Component = WordIcons[name];
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Component, { fontSize: size, className, "aria-hidden": "true" });
}

// src/components/Ribbon.tsx
var import_jsx_runtime5 = __toESM(require_jsx_runtime(), 1);
var SIZE_OPTIONS = buildSizeOptions();
var TABS = [
  { key: "home", label: "\u5F00\u59CB" },
  { key: "insert", label: "\u63D2\u5165" },
  { key: "draw", label: "\u7ED8\u56FE" },
  { key: "design", label: "\u8BBE\u8BA1" },
  { key: "layout", label: "\u5E03\u5C40" },
  { key: "references", label: "\u5F15\u7528" },
  { key: "mailings", label: "\u90AE\u4EF6" },
  { key: "review", label: "\u5BA1\u9605" },
  { key: "view", label: "\u89C6\u56FE" },
  { key: "help", label: "\u5E2E\u52A9" }
];
var TABLE_TABS = [
  { key: "table-design", label: "\u8868\u8BBE\u8BA1" },
  { key: "table-layout", label: "\u8868\u5E03\u5C40" }
];
var HEADER_PRESETS = [
  { key: "blank", label: "\u7A7A\u767D", implemented: true, preset: "blank" },
  { key: "three-col", label: "\u7A7A\u767D\uFF08\u4E09\u680F\uFF09", implemented: true, preset: "three-col" },
  { key: "border", label: "\u8FB9\u7EBF\u578B", implemented: true, preset: "border" },
  { key: "page-number", label: "\u7B80\u5355\u7F16\u53F7", implemented: true, preset: "page-number" },
  { key: "austin", label: "\u5965\u65AF\u6C40", implemented: false },
  { key: "filigree", label: "\u82B1\u4E1D", implemented: false },
  { key: "retro", label: "\u6000\u65E7", implemented: false }
];
var TEXTBOX_PRESETS = [
  { key: "simple", label: "\u7B80\u5355\u6587\u672C\u6846", implemented: true },
  { key: "horizontal", label: "\u6A2A\u6392\u6587\u672C\u6846", implemented: true },
  { key: "vertical", label: "\u7AD6\u6392\u6587\u672C\u6846", implemented: true, vertical: true },
  { key: "austin", label: "\u5965\u65AF\u6C40\u63D0\u8981\u680F / \u5F15\u8A00", implemented: false },
  { key: "sidebar-line", label: "\u8FB9\u7EBF\u578B\u63D0\u8981\u680F / \u5F15\u8FF0", implemented: false },
  { key: "filigree", label: "\u82B1\u4E1D\u63D0\u8981\u680F / \u5F15\u8A00", implemented: false },
  { key: "retro", label: "\u6000\u65E7\u578B\u63D0\u8981\u680F / \u5F15\u8A00", implemented: false },
  { key: "intense", label: "\u79EF\u5206\u63D0\u8981\u680F / \u5F15\u8A00", implemented: false },
  { key: "basic", label: "\u57FA\u672C\u578B\u63D0\u8981\u680F", implemented: false }
];
function WIconButton({
  icon,
  label,
  title,
  active,
  disabled,
  onClick,
  small,
  colorDot
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
    "button",
    {
      type: "button",
      className: `w-icon-btn${active ? " active" : ""}${small ? " small" : ""}`,
      title: title ?? label,
      "aria-label": label,
      "aria-pressed": active,
      disabled,
      onClick,
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "w-icon-wrap", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: icon, size: small ? 15 : 18 }),
          colorDot && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "w-color-dot", style: { background: colorDot } })
        ] }),
        small && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "w-icon-caption", children: label })
      ]
    }
  );
}
function WGroup({ name, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-ribbon-group", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-ribbon-group-body", children }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-ribbon-group-footer", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: name }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "launcher", size: 10 })
    ] })
  ] });
}
function Ribbon(props) {
  const { editor, selection, tab, onTabChange, mode } = props;
  const readonly = mode === "view";
  const chain = () => editor?.chain().focus();
  const [formatPainter, setFormatPainter] = (0, import_react9.useState)(false);
  const paintedMarks = (0, import_react9.useRef)([]);
  const [openMenu, setOpenMenu] = (0, import_react9.useState)(null);
  const toggleMenu = (key) => setOpenMenu((cur) => cur === key ? null : key);
  const closeMenu = () => setOpenMenu(null);
  const customStyleList = props.customStyles ?? [];
  const styleCatalog = allStyles(customStyleList);
  const mainStyleCards = [
    { id: "body", className: "style-body" },
    { id: "no-spacing", className: "style-no-spacing" },
    { id: "h1", className: "style-h1" },
    { id: "h2", className: "style-h2" },
    { id: "title", className: "style-title" },
    { id: "subtitle", className: "style-subtitle" }
  ];
  const fontChoices = buildFontChoices(selection.font, props.fonts);
  const applyFontFamily = (requested) => {
    if (!requested) return;
    if (props.fonts.length > 0) {
      const resolved = resolveFontFamily(requested, props.fonts);
      if (!resolved) {
        props.onNotify(`\u672C\u673A\u672A\u5B89\u88C5\u5B57\u4F53\u300C${requested}\u300D\uFF0C\u5DF2\u4FDD\u6301\u5F53\u524D\u5B57\u4F53`);
        return;
      }
      chain()?.setMark("textStyle", { fontFamily: resolved }).run();
      return;
    }
    chain()?.setMark("textStyle", { fontFamily: requested }).run();
  };
  const applySize = (value) => {
    const opt = SIZE_OPTIONS.find((o) => o.value === value);
    if (!opt) return;
    chain()?.setMark("textStyle", {
      fontSize: `${opt.pt ?? 10.5}pt`,
      ...opt.mode === "zh" ? { zhArg: opt.arg } : { zhArg: null },
      color: selection.color === "\u6DF7\u5408" ? null : selection.color,
      ...selection.font === "\u6DF7\u5408" ? {} : { fontFamily: selection.font }
    }).run();
  };
  const changeSize = (delta) => {
    const currentPt = SIZE_OPTIONS.find((o) => o.value === selection.sizeValue)?.pt ?? 10.5;
    const next = SIZE_OPTIONS.filter((o) => o.mode === "pt").reduce(
      (best, o) => Math.abs((o.pt ?? 0) - (currentPt + delta)) < Math.abs((best.pt ?? 0) - (currentPt + delta)) ? o : best
    );
    if (next) applySize(next.value);
  };
  const readClipboard = async () => {
    try {
      return await navigator.clipboard.readText();
    } catch {
      props.onNotify("\u6D4F\u89C8\u5668/WebView \u526A\u8D34\u677F\u8BFB\u53D6\u53D7\u9650\uFF0C\u8BF7\u4F7F\u7528 Ctrl+V \u7C98\u8D34");
      return "";
    }
  };
  const writeClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      props.onNotify("\u526A\u8D34\u677F\u5199\u5165\u53D7\u9650\uFF0C\u8BF7\u4F7F\u7528 Ctrl+C / Ctrl+X");
    }
  };
  const copySelection = async () => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const text = editor.state.doc.textBetween(from, to, "\n");
    await writeClipboard(text);
    paintedMarks.current = editor.state.selection.$from.marks().map((m) => ({
      type: m.type.name,
      attrs: { ...m.attrs }
    }));
  };
  const cutSelection = async () => {
    if (readonly || !editor) return;
    await copySelection();
    chain()?.deleteSelection().run();
  };
  const pasteClipboard = async () => {
    if (readonly) return;
    const text = await readClipboard();
    if (text) chain()?.insertContent(text).run();
  };
  const toggleFormatPainter = () => {
    if (readonly || !editor) return;
    if (!formatPainter) {
      paintedMarks.current = editor.state.selection.$from.marks().map((m) => ({
        type: m.type.name,
        attrs: { ...m.attrs }
      }));
      setFormatPainter(true);
      props.onNotify("\u683C\u5F0F\u5237\u5DF2\u542F\u7528\uFF1A\u9009\u62E9\u76EE\u6807\u6587\u5B57\u5E94\u7528\u683C\u5F0F");
    } else {
      const marks = paintedMarks.current;
      const { from, to } = editor.state.selection;
      if (from !== to && marks.length) {
        const tr = editor.state.tr;
        for (const m of marks) {
          const markType = editor.schema.marks[m.type];
          if (markType) tr.addMark(from, to, markType.create(m.attrs));
        }
        editor.view.dispatch(tr);
      }
      setFormatPainter(false);
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
    openMenu && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-menu-scrim", "aria-hidden": "true", onClick: closeMenu }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-tab-row", "data-tauri-no-drag": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "button",
        {
          type: "button",
          className: "w-tab w-tab-file",
          onClick: () => props.onOpenBackstage("home"),
          children: "\u6587\u4EF6"
        }
      ),
      TABS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "button",
        {
          type: "button",
          className: `w-tab${tab === item.key ? " active" : ""}`,
          onClick: () => onTabChange(item.key),
          children: item.label
        },
        item.key
      )),
      props.tableApi.inTable && TABLE_TABS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "button",
        {
          type: "button",
          className: `w-tab w-tab-table${tab === item.key ? " active" : ""}`,
          onClick: () => onTabChange(item.key),
          children: item.label
        },
        item.key
      )),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "w-tab-spacer" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("button", { type: "button", className: "w-tab-right-btn", onClick: props.onAddComment, disabled: readonly, title: "\u65B0\u5EFA\u6279\u6CE8 (Ctrl+Alt+M)", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "comment", size: 15 }),
        " \u6279\u6CE8"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
        "select",
        {
          className: "w-mode-select",
          "aria-label": "\u7F16\u8F91\u6A21\u5F0F",
          title: "\u7F16\u8F91 / \u5BA1\u9605 / \u67E5\u770B\u6A21\u5F0F",
          value: mode,
          onChange: (e) => props.onModeChange(e.target.value),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "edit", children: "\u7F16\u8F91" }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "review", children: "\u5BA1\u9605" }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "view", children: "\u67E5\u770B" })
          ]
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("button", { type: "button", className: "w-share-btn", disabled: true, title: "\u5C1A\u672A\u5B9E\u73B0\uFF1A\u5171\u4EAB\u4E0E\u534F\u4F5C\uFF08\u4EC5\u672C\u5730\u5904\u7406\uFF09", onClick: () => {
      }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "share", size: 14 }),
        " \u5171\u4EAB"
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-ribbon", children: [
      tab === "home" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u526A\u8D34\u677F", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-clipboard", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("button", { type: "button", className: "w-paste-large", disabled: readonly, onClick: () => void pasteClipboard(), title: "\u7C98\u8D34 (Ctrl+V)", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "paste", size: 28 }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: "\u7C98\u8D34" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-clipboard-stack", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "cut", label: "\u526A\u5207", small: true, disabled: readonly, onClick: () => void cutSelection() }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "copy", label: "\u590D\u5236", small: true, onClick: () => void copySelection() }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "formatPainter", label: "\u683C\u5F0F\u5237", small: true, active: formatPainter, disabled: readonly, onClick: toggleFormatPainter })
          ] })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(WGroup, { name: "\u5B57\u4F53", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-ribbon-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
              "select",
              {
                className: "w-font-combo",
                "aria-label": "\u5B57\u4F53",
                title: "\u5B57\u4F53",
                value: selection.font === "\u6DF7\u5408" ? "" : selection.font,
                disabled: readonly,
                onChange: (e) => applyFontFamily(e.target.value),
                children: [
                  selection.font === "\u6DF7\u5408" && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "", children: "\u6DF7\u5408" }),
                  fontChoices.map((f) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: f, children: f }, f))
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
              "select",
              {
                className: "w-size-combo",
                "aria-label": "\u5B57\u53F7",
                title: "\u5B57\u53F7\uFF08\u4E2D\u6587\u53F7\u6570 + pt\uFF09",
                value: selection.sizeValue,
                disabled: readonly,
                onChange: (e) => applySize(e.target.value),
                children: [
                  selection.sizeValue === "\u6DF7\u5408" && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "\u6DF7\u5408", children: "\u6DF7\u5408" }),
                  SIZE_OPTIONS.map((o) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: o.value, children: o.label }, o.value))
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "fontIncrease", label: "\u589E\u5927\u5B57\u53F7", disabled: readonly, onClick: () => changeSize(2) }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "fontDecrease", label: "\u51CF\u5C0F\u5B57\u53F7", disabled: readonly, onClick: () => changeSize(-2) }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "textCase", label: "\u66F4\u6539\u5927\u5C0F\u5199\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09", disabled: true, onClick: () => {
            } }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "clearFormatting", label: "\u6E05\u9664\u683C\u5F0F", disabled: readonly, onClick: () => chain()?.unsetAllMarks().run() })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-ribbon-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "bold", label: "\u52A0\u7C97 (Ctrl+B)", active: selection.bold, disabled: readonly, onClick: () => chain()?.toggleBold().run() }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "italic", label: "\u503E\u659C (Ctrl+I)", active: selection.italic, disabled: readonly, onClick: () => chain()?.toggleItalic().run() }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "underline", label: "\u4E0B\u5212\u7EBF (Ctrl+U)", active: selection.underline, disabled: readonly, onClick: () => chain()?.toggleUnderline().run() }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "strike", label: "\u5220\u9664\u7EBF", active: selection.strike, disabled: readonly, onClick: () => chain()?.toggleStrike().run() }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "subscript", label: "\u4E0B\u6807\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09", disabled: true, onClick: () => {
            } }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "superscript", label: "\u4E0A\u6807\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09", disabled: true, onClick: () => {
            } }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "textEffects", label: "\u6587\u672C\u6548\u679C\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09", disabled: true, onClick: () => {
            } }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "highlight", label: "\u7A81\u51FA\u663E\u793A", active: selection.highlight, disabled: readonly, onClick: () => chain()?.toggleHighlight().run() }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { className: "w-color-picker", title: "\u5B57\u4F53\u989C\u8272", children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "fontColor", size: 18 }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "w-color-dot", style: { background: selection.color } }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                "input",
                {
                  type: "color",
                  "aria-label": "\u5B57\u4F53\u989C\u8272",
                  disabled: readonly,
                  value: selection.color,
                  onChange: (e) => chain()?.setColor(e.target.value).run()
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "borders", label: "\u5B57\u7B26\u8FB9\u6846\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09", disabled: true, onClick: () => {
            } })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(WGroup, { name: "\u6BB5\u843D", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-ribbon-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "bulletList", label: "\u9879\u76EE\u7B26\u53F7", active: selection.bulletList, disabled: readonly, onClick: () => chain()?.toggleBulletList().run() }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "numberedList", label: "\u7F16\u53F7", active: selection.orderedList, disabled: readonly, onClick: () => chain()?.toggleOrderedList().run() }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "multilevelList", label: "\u591A\u7EA7\u5217\u8868\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09", disabled: true, onClick: () => {
            } }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "indentDecrease", label: "\u51CF\u5C11\u7F29\u8FDB", disabled: readonly, onClick: () => chain()?.liftListItem("listItem").run() }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "indentIncrease", label: "\u589E\u52A0\u7F29\u8FDB", disabled: readonly, onClick: () => chain()?.sinkListItem("listItem").run() }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "sort", label: "\u6392\u5E8F\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09", disabled: true, onClick: () => {
            } }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "paragraphMarks", label: "\u7F16\u8F91\u6807\u8BB0\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09", disabled: true, onClick: () => {
            } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-ribbon-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "alignLeft", label: "\u5DE6\u5BF9\u9F50", active: selection.align === "left", onClick: () => chain()?.setTextAlign("left").run() }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "alignCenter", label: "\u5C45\u4E2D", active: selection.align === "center", onClick: () => chain()?.setTextAlign("center").run() }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "alignRight", label: "\u53F3\u5BF9\u9F50", active: selection.align === "right", onClick: () => chain()?.setTextAlign("right").run() }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "alignJustify", label: "\u4E24\u7AEF\u5BF9\u9F50", active: selection.align === "justify", onClick: () => chain()?.setTextAlign("justify").run() }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "lineSpacing", label: "\u884C\u8DDD\uFF08\u7531\u6587\u6863 Typst \u914D\u7F6E\u63A7\u5236\uFF09", disabled: true, onClick: () => {
            } }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "shading", label: "\u5E95\u7EB9", title: "\u5E95\u7EB9\uFF08\u4EE5\u7A81\u51FA\u663E\u793A\u5B9E\u73B0\uFF09", disabled: readonly, onClick: () => chain()?.toggleHighlight().run() }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "borders", label: "\u6BB5\u843D\u8FB9\u6846\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09", disabled: true, onClick: () => {
            } })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-ribbon-group w-style-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-ribbon-group-body w-style-gallery-wrap", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-style-gallery", children: mainStyleCards.map((card) => {
              const style = findStyle(card.id, customStyleList);
              if (!style) return null;
              return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                "button",
                {
                  type: "button",
                  className: `w-style-card ${card.className}${selection.style === style.label ? " active" : ""}`,
                  disabled: readonly,
                  title: style.description ? `${style.label}\uFF1A${style.description}` : style.label,
                  onClick: () => props.onApplyStyle(style.id),
                  children: style.label
                },
                style.id
              );
            }) }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-style-gallery-nav", children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                "button",
                {
                  type: "button",
                  className: "w-style-expand",
                  title: "\u5C55\u5F00\u6837\u5F0F\u5E93\uFF08\u66F4\u591A\u6837\u5F0F / \u521B\u5EFA\u6837\u5F0F / \u6E05\u9664\u683C\u5F0F / \u5E94\u7528\u6837\u5F0F\uFF09",
                  "aria-label": "\u5C55\u5F00\u6837\u5F0F\u5E93",
                  "aria-expanded": openMenu === "styles",
                  onClick: () => toggleMenu("styles"),
                  children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "chevronDown", size: 12 })
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "w-style-expand", title: "\u6EDA\u52A8\u6837\u5F0F\u5E93", disabled: true, onClick: () => {
              }, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "chevronRight", size: 12 }) })
            ] }),
            openMenu === "styles" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-ribbon-menu w-style-menu", role: "menu", "aria-label": "\u6837\u5F0F\u5E93\u5C55\u5F00\u83DC\u5355", children: [
              ["emphasis", "reference"].map((group) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-menu-section", children: [
                group === "emphasis" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-menu-title", children: "\u5F3A\u8C03\u4E0E\u5F15\u7528" }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-menu-title", children: "\u53C2\u8003\u4E0E\u5217\u8868" }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-menu-grid", children: styleCatalog.filter((s) => s.group === group).map((s) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                  "button",
                  {
                    type: "button",
                    role: "menuitem",
                    className: `w-menu-style-item style-${s.id}${selection.style === s.label ? " active" : ""}`,
                    disabled: readonly,
                    title: s.description ?? s.label,
                    onClick: () => {
                      props.onApplyStyle(s.id);
                      closeMenu();
                    },
                    children: s.label
                  },
                  s.id
                )) })
              ] }, group)),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-menu-footer", children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: readonly, onClick: () => {
                  closeMenu();
                  props.onOpenCreateStyle();
                }, children: "\u521B\u5EFA\u6837\u5F0F(S)\u2026" }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                  "button",
                  {
                    type: "button",
                    role: "menuitem",
                    disabled: readonly,
                    onClick: () => {
                      closeMenu();
                      chain()?.unsetAllMarks().unsetBlockquote().run();
                      props.onNotify("\u5DF2\u6E05\u9664\u5B57\u7B26\u683C\u5F0F");
                    },
                    children: "\u6E05\u9664\u683C\u5F0F(C)"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", onClick: () => {
                  closeMenu();
                  props.onOpenApplyStyles();
                }, children: "\u5E94\u7528\u6837\u5F0F(A)\u2026" })
              ] })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-ribbon-group-footer", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: "\u6837\u5F0F" }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              "button",
              {
                type: "button",
                className: "w-launcher-btn",
                title: "\u6253\u5F00\u6837\u5F0F\u7A97\u683C\uFF08\u5E94\u7528\u6837\u5F0F\uFF09",
                "aria-label": "\u6253\u5F00\u6837\u5F0F\u7A97\u683C",
                onClick: props.onOpenApplyStyles,
                children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "launcher", size: 10 })
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u7F16\u8F91", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-edit-stack", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "find", label: "\u67E5\u627E (Ctrl+F)", onClick: props.onFind, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "edit", label: "\u66FF\u6362 (Ctrl+H)", disabled: readonly, onClick: props.onReplace, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "select", label: "\u9009\u62E9", onClick: () => editor?.commands.selectAll(), small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u6279\u6CE8\u4E0E\u6A21\u5F0F", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-edit-stack", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "comment", label: "\u65B0\u5EFA\u6279\u6CE8", title: "\u65B0\u5EFA\u6279\u6CE8 (Ctrl+Alt+M)", disabled: readonly, onClick: props.onAddComment, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "review", label: "\u5BA1\u9605\u6A21\u5F0F", title: "\u5BA1\u9605\u6A21\u5F0F\uFF1A\u53EF\u7F16\u8F91\u5E76\u8BB0\u5F55\u4FEE\u8BA2 (Ctrl+Shift+E)", active: mode === "review", disabled: readonly, onClick: () => props.onModeChange(mode === "review" ? "edit" : "review"), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "eye", label: "\u67E5\u770B\u6A21\u5F0F", title: "\u67E5\u770B\u6A21\u5F0F\uFF08\u53EA\u8BFB\uFF09", active: mode === "view", onClick: () => props.onModeChange(mode === "view" ? "edit" : "view"), small: true })
        ] }) })
      ] }),
      tab === "insert" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u8868\u683C", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row w-dropdown-anchor", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
            "button",
            {
              type: "button",
              className: "w-dropdown-btn",
              "aria-label": "\u8868\u683C",
              title: "\u63D2\u5165\u8868\u683C\uFF1A\u7F51\u683C\u9009\u62E9\u6216\u5BF9\u8BDD\u6846\uFF08\u5217\u6570/\u884C\u6570/\u81EA\u52A8\u8C03\u6574\uFF09",
              "aria-haspopup": "menu",
              "aria-expanded": openMenu === "table",
              disabled: readonly,
              onClick: () => toggleMenu("table"),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "table", size: 18 }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: "\u8868\u683C" }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "chevronDown", size: 10 })
              ]
            }
          ),
          openMenu === "table" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-ribbon-menu w-table-menu", role: "menu", "aria-label": "\u8868\u683C\u63D2\u5165\u83DC\u5355", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              InsertTableGrid,
              {
                onPick: (rows, cols) => {
                  closeMenu();
                  props.tableApi.insertTableAt(rows, cols);
                }
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-menu-footer w-menu-footer-col", children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                "button",
                {
                  type: "button",
                  role: "menuitem",
                  disabled: readonly,
                  onClick: () => {
                    closeMenu();
                    props.onInsertTable();
                  },
                  children: "\u63D2\u5165\u8868\u683C(I)\u2026"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: true, title: "\u6682\u672A\u5B9E\u73B0\uFF1A\u7ED8\u5236\u8868\u683C\uFF08\u7559 W3-2\uFF09", children: "\u7ED8\u5236\u8868\u683C(D)" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: true, title: "\u6682\u672A\u5B9E\u73B0\uFF1A\u6587\u672C\u8F6C\u6362\u6210\u8868\u683C\uFF08\u7559 W3-2\uFF09", children: "\u6587\u672C\u8F6C\u6362\u6210\u8868\u683C(V)\u2026" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: true, title: "\u6682\u672A\u5B9E\u73B0\uFF1AExcel \u7535\u5B50\u8868\u683C", children: "Excel \u7535\u5B50\u8868\u683C(X)" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: true, title: "\u6682\u672A\u5B9E\u73B0\uFF1A\u5FEB\u901F\u8868\u683C\uFF08\u6837\u5F0F\u5305\u6A21\u5757\u540E\u7EED\u7248\u672C\u63D0\u4F9B\uFF09", children: "\u5FEB\u901F\u8868\u683C(T)\u25B8" })
            ] })
          ] })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u63D2\u56FE\u4E0E\u5BF9\u8C61", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "image", label: "\u63D2\u5165\u56FE\u7247", title: "\u63D2\u5165\u56FE\u7247\uFF08\u590D\u5236\u5230 assets/\uFF09\uFF1B\u4E5F\u53EF Ctrl+V \u7C98\u8D34\u56FE\u7247", disabled: readonly, onClick: props.onInsertImage, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "edit", label: "\u516C\u5F0F", title: "\u63D2\u5165\u884C\u5185\u516C\u5F0F\uFF08Typst $...$\uFF09", disabled: readonly, onClick: props.onInsertMath, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "comment", label: "\u811A\u6CE8", title: "\u63D2\u5165\u811A\u6CE8\uFF08Typst #footnote\uFF09", disabled: readonly, onClick: props.onInsertFootnote, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "link", label: "\u94FE\u63A5", disabled: readonly, onClick: props.onInsertLink, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "arrowRight", label: "\u4EA4\u53C9\u5F15\u7528", title: "\u63D2\u5165\u5BF9\u6807\u9898\u7684\u4EA4\u53C9\u5F15\u7528\uFF08@h-N\uFF09", disabled: readonly, onClick: props.onInsertCrossRef, small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u9875\u7709\u548C\u9875\u811A", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row w-dropdown-anchor", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
            "button",
            {
              type: "button",
              className: "w-dropdown-btn",
              "aria-label": "\u9875\u7709\u548C\u9875\u811A",
              title: "\u9875\u7709\u548C\u9875\u811A\u9884\u8BBE\uFF08\u6620\u5C04 Typst #set page(header:, footer:)\uFF09",
              "aria-haspopup": "menu",
              "aria-expanded": openMenu === "header",
              disabled: readonly,
              onClick: () => toggleMenu("header"),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "document", size: 18 }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: "\u9875\u7709\u548C\u9875\u811A" }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "chevronDown", size: 10 })
              ]
            }
          ),
          openMenu === "header" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-ribbon-menu w-header-menu", role: "menu", "aria-label": "\u9875\u7709\u548C\u9875\u811A\u9884\u8BBE", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-menu-title", children: "\u5185\u7F6E\u9884\u8BBE\uFF08\u70B9\u51FB\u5E94\u7528\u5230\u6574\u7BC7\u6587\u6863\uFF09" }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-preset-grid", children: HEADER_PRESETS.map((p) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
              "button",
              {
                type: "button",
                role: "menuitem",
                className: `w-preset-tile hf-thumb-${p.key}${p.implemented && props.headerFooter?.preset === p.preset ? " active" : ""}`,
                disabled: !p.implemented || readonly,
                title: p.implemented ? `\u5E94\u7528\u9875\u7709/\u9875\u811A\u9884\u8BBE\uFF1A${p.label}` : `\u5C1A\u672A\u5B9E\u73B0\uFF1A${p.label}\uFF08\u53EF\u6309\u89C4\u683C\u540E\u7EED\u7248\u672C\u8865\u5145\uFF09`,
                onClick: () => {
                  props.onApplyHeaderFooterPreset(p.preset);
                  closeMenu();
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "w-preset-thumb", "aria-hidden": "true" }),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "w-preset-label", children: p.label }),
                  !p.implemented && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "w-preset-tag", children: "\u6682\u672A\u5B9E\u73B0" })
                ]
              },
              p.key
            )) }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-menu-footer w-menu-footer-col", children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: true, title: "\u5C1A\u672A\u5B9E\u73B0\uFF1AOffice.com \u5728\u7EBF\u6A21\u677F\uFF08TypDoc \u5B8C\u5168\u672C\u5730\u8FD0\u884C\uFF09", children: "Office.com \u5176\u4ED6\u9875\u7709/\u9875\u811A\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: readonly, onClick: () => {
                closeMenu();
                props.onOpenHeaderFooterEdit();
              }, children: "\u7F16\u8F91\u9875\u7709/\u9875\u811A\u2026" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: readonly, onClick: () => {
                closeMenu();
                props.onRemoveHeaderFooter();
              }, children: "\u5220\u9664\u9875\u7709/\u9875\u811A" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: true, title: "\u5C1A\u672A\u5B9E\u73B0\uFF1A\u4FDD\u5B58\u5230\u9875\u7709\u5E93\uFF08\u6837\u5F0F\u5305\u6A21\u5757\u540E\u7EED\u7248\u672C\u63D0\u4F9B\uFF09", children: "\u4FDD\u5B58\u5230\u9875\u7709\u5E93\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09" })
            ] })
          ] })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u6587\u672C", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row w-dropdown-anchor", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
            "button",
            {
              type: "button",
              className: "w-dropdown-btn",
              "aria-label": "\u6587\u672C\u6846",
              title: "\u6587\u672C\u6846\uFF08\u6620\u5C04 Typst #block \u8FD1\u4F3C\uFF1A\u6A2A\u6392 / \u7AD6\u6392\uFF09",
              "aria-haspopup": "menu",
              "aria-expanded": openMenu === "textbox",
              disabled: readonly,
              onClick: () => toggleMenu("textbox"),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "edit", size: 18 }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: "\u6587\u672C\u6846" }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "chevronDown", size: 10 })
              ]
            }
          ),
          openMenu === "textbox" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-ribbon-menu w-textbox-menu", role: "menu", "aria-label": "\u6587\u672C\u6846\u9884\u8BBE", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-menu-title", children: "\u5185\u7F6E\u6837\u5F0F" }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-preset-grid", children: TEXTBOX_PRESETS.map((p) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
              "button",
              {
                type: "button",
                role: "menuitem",
                className: "w-preset-tile tb-thumb-card",
                disabled: !p.implemented || readonly,
                title: p.implemented ? `\u63D2\u5165${p.label}\uFF08\u6620\u5C04 Typst #block\uFF09` : `\u6682\u672A\u5B9E\u73B0\uFF1A${p.label}\uFF08\u4EC5\u5C55\u793A\u7F29\u7565\u56FE\uFF09`,
                onClick: () => {
                  props.onInsertTextBox(Boolean(p.vertical));
                  closeMenu();
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "w-preset-thumb", "aria-hidden": "true" }),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "w-preset-label", children: p.label }),
                  !p.implemented && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "w-preset-tag", children: "\u6682\u672A\u5B9E\u73B0" })
                ]
              },
              p.key
            )) }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-menu-footer w-menu-footer-col", children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: true, title: "\u5C1A\u672A\u5B9E\u73B0\uFF1A\u5176\u4ED6\u6587\u672C\u6846\uFF08\u5728\u7EBF\u6A21\u677F\uFF09", children: "\u5176\u4ED6\u6587\u672C\u6846\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: readonly, onClick: () => {
                props.onInsertTextBox(false);
                closeMenu();
              }, children: "\u7ED8\u5236\u6A2A\u6392\u6587\u672C\u6846" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: readonly, onClick: () => {
                props.onInsertTextBox(true);
                closeMenu();
              }, children: "\u7ED8\u5236\u7AD6\u6392\u6587\u672C\u6846" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: true, title: "\u5C1A\u672A\u5B9E\u73B0\uFF1A\u4FDD\u5B58\u5230\u6587\u672C\u6846\u5E93\uFF08\u6837\u5F0F\u5305\u6A21\u5757\u540E\u7EED\u7248\u672C\u63D0\u4F9B\uFF09", children: "\u4FDD\u5B58\u5230\u6587\u672C\u6846\u5E93\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09" })
            ] })
          ] })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u9875\u9762\u4E0E\u5F15\u7528", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row w-dropdown-anchor", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
            "button",
            {
              type: "button",
              className: "w-dropdown-btn",
              "aria-label": "\u76EE\u5F55",
              title: "\u76EE\u5F55\uFF08Typst #outline\uFF09",
              "aria-haspopup": "menu",
              "aria-expanded": openMenu === "toc",
              disabled: readonly,
              onClick: () => toggleMenu("toc"),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "table", size: 18 }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: "\u76EE\u5F55" }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "chevronDown", size: 10 })
              ]
            }
          ),
          openMenu === "toc" && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-ribbon-menu w-toc-menu", role: "menu", "aria-label": "\u76EE\u5F55", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-menu-footer w-menu-footer-col", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: readonly, onClick: () => {
              closeMenu();
              props.onInsertTocStyle("auto1");
            }, children: "\u81EA\u52A8\u76EE\u5F55 1\uFF08\u6807\u9898 + \u4E09\u7EA7\u6DF1\u5EA6 + \u81EA\u52A8\u7F29\u8FDB\uFF09" }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: readonly, onClick: () => {
              closeMenu();
              props.onInsertTocStyle("auto2");
            }, children: "\u81EA\u52A8\u76EE\u5F55 2\uFF08\u65E0\u6807\u9898 + \u4E24\u7EA7\u6DF1\u5EA6 + 1em \u7F29\u8FDB\uFF09" }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: readonly, onClick: () => {
              closeMenu();
              props.onInsertTocStyle("custom");
            }, children: "\u81EA\u5B9A\u4E49\u76EE\u5F55\u2026" }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: readonly, onClick: () => {
              closeMenu();
              props.onRemoveToc();
            }, children: "\u5220\u9664\u76EE\u5F55" }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", role: "menuitem", disabled: true, title: "\u5C1A\u672A\u5B9E\u73B0\uFF1A\u4FDD\u5B58\u5230\u76EE\u5F55\u5E93\uFF08\u6837\u5F0F\u5305\u6A21\u5757\u540E\u7EED\u7248\u672C\u63D0\u4F9B\uFF09", children: "\u4FDD\u5B58\u5230\u76EE\u5F55\u5E93\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09" })
          ] }) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "new", label: "\u5206\u9875\u7B26", title: "\u63D2\u5165\u5206\u9875\u7B26\uFF08#pagebreak\uFF09", disabled: readonly, onClick: props.onInsertPageBreak, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "review", label: "\u53C2\u8003\u6587\u732E", title: "\u63D2\u5165\u53C2\u8003\u6587\u732E\uFF08\u57FA\u7840\uFF1A\u624B\u52A8\u6761\u76EE\uFF09", disabled: readonly, onClick: props.onInsertBibliography, small: true })
        ] }) }),
        editor?.isActive("image") && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u56FE\u7247\u5E03\u5C40", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "zoomOut", label: "25%", title: "\u56FE\u7247\u5BBD\u5EA6 25%", disabled: readonly, onClick: () => props.onImageWidth("25%"), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "zoomOut", label: "50%", title: "\u56FE\u7247\u5BBD\u5EA6 50%", disabled: readonly, onClick: () => props.onImageWidth("50%"), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "zoomIn", label: "75%", title: "\u56FE\u7247\u5BBD\u5EA6 75%", disabled: readonly, onClick: () => props.onImageWidth("75%"), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "zoomIn", label: "100%", title: "\u56FE\u7247\u5BBD\u5EA6 100%", disabled: readonly, onClick: () => props.onImageWidth(null), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "document", label: "\u9898\u6CE8", title: "\u4E3A\u9009\u4E2D\u7684\u56FE\u7247\u8BBE\u7F6E\u9898\u6CE8\uFF08#figure\uFF09", disabled: readonly, onClick: props.onImageCaption, small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u52A0\u8F7D\u9879\uFF08\u4EC5\u5165\u53E3\uFF09", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "launcher", label: "OfficePLUS", title: "\u5C1A\u672A\u5B9E\u73B0\uFF1A\u7B2C\u4E09\u65B9\u52A0\u8F7D\u9879\uFF0C\u4EC5\u4FDD\u7559\u5165\u53E3", disabled: true, onClick: () => {
          }, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "launcher", label: "AxMath", title: "\u5C1A\u672A\u5B9E\u73B0\uFF1A\u7B2C\u4E09\u65B9\u516C\u5F0F\u52A0\u8F7D\u9879\uFF0C\u4EC5\u4FDD\u7559\u5165\u53E3\uFF08\u8BF7\u7528\u5185\u7F6E\u516C\u5F0F\uFF09", disabled: true, onClick: () => {
          }, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "launcher", label: "PDF \u5DE5\u5177\u7BB1", title: "\u5C1A\u672A\u5B9E\u73B0\uFF1A\u7B2C\u4E09\u65B9 PDF \u52A0\u8F7D\u9879\uFF0C\u4EC5\u4FDD\u7559\u5165\u53E3\uFF08\u53EF\u7528\u5BFC\u51FA PDF\uFF09", disabled: true, onClick: () => {
          }, small: true })
        ] }) })
      ] }),
      tab === "table-design" && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_jsx_runtime5.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u8868\u683C\u6837\u5F0F\uFF08W3-2\uFF09", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-placeholder-ribbon", style: { maxWidth: 520 }, children: "\u8868\u8BBE\u8BA1\uFF08\u6837\u5F0F\u7F29\u7565\u56FE\u753B\u5ECA / \u8FB9\u6846\u5E95\u7EB9 / \u8FB9\u6846\u5237\uFF09\u5C1A\u672A\u5B9E\u73B0\uFF1A\u7559 W3-2\u300C\u8868\u683C\u6837\u5F0F/\u8868\u8BBE\u8BA1\u5C42\u300D\u6CE2\u6B21\u3002\u5F53\u524D\u53EF\u7528\uFF1A\u8868\u5E03\u5C40\u9009\u9879\u5361\uFF08\u63D2\u5165\u884C\u5217/\u5408\u5E76\u62C6\u5206/\u5BF9\u9F50/\u5206\u5E03\u7B49\uFF09\u3002" }) }) }),
      tab === "table-layout" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u9009\u62E9", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "select", label: "\u9009\u62E9\u5355\u5143\u683C", disabled: readonly, onClick: () => props.tableApi.select("cell"), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "select", label: "\u9009\u62E9\u884C", disabled: readonly, onClick: () => props.tableApi.select("row"), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "select", label: "\u9009\u62E9\u5217", disabled: readonly, onClick: () => props.tableApi.select("column"), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "select", label: "\u9009\u62E9\u8868\u683C", disabled: readonly, onClick: () => props.tableApi.select("table"), small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u884C\u548C\u5217", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "new", label: "\u5728\u4E0A\u65B9\u63D2\u5165\u884C", disabled: readonly, onClick: props.tableApi.insertRowAbove, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "new", label: "\u5728\u4E0B\u65B9\u63D2\u5165\u884C", disabled: readonly, onClick: props.tableApi.insertRowBelow, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "arrowRight", label: "\u5728\u5DE6\u4FA7\u63D2\u5165\u5217", disabled: readonly, onClick: props.tableApi.insertColumnLeft, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "arrowRight", label: "\u5728\u53F3\u4FA7\u63D2\u5165\u5217", disabled: readonly, onClick: props.tableApi.insertColumnRight, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "close", label: "\u5220\u9664\u884C", disabled: readonly, onClick: props.tableApi.deleteRow, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "close", label: "\u5220\u9664\u5217", disabled: readonly, onClick: props.tableApi.deleteColumn, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "clearFormatting", label: "\u5220\u9664\u5355\u5143\u683C", title: "\u5220\u9664\u5355\u5143\u683C\uFF08\u56DB\u9009\u4E00\u5BF9\u8BDD\u6846\uFF09", disabled: readonly, onClick: props.tableApi.onOpenDeleteCells, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "table", label: "\u5220\u9664\u8868\u683C", disabled: readonly, onClick: props.tableApi.deleteTable, small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u5408\u5E76", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "table", label: "\u5408\u5E76\u5355\u5143\u683C", title: "\u5408\u5E76\u9009\u533A\u76F8\u90BB\u5355\u5143\u683C\uFF08\u65E0\u5BF9\u8BDD\u6846\uFF09", disabled: readonly, onClick: props.tableApi.merge, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "clearFormatting", label: "\u62C6\u5206\u5355\u5143\u683C", title: "\u62C6\u5206\u5355\u5143\u683C\uFF08\u5217\u6570/\u884C\u6570/\u62C6\u5206\u524D\u5408\u5E76\uFF09", disabled: readonly, onClick: props.tableApi.onOpenSplitCell, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "table", label: "\u62C6\u5206\u8868\u683C", title: "\u4ECE\u5149\u6807\u6240\u5728\u884C\u8D77\u62C6\u6210\u4E24\u5F20\u8868", disabled: readonly, onClick: props.tableApi.splitTable, small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u5355\u5143\u683C\u5927\u5C0F", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "new", label: "\u5206\u5E03\u884C", title: "\u5404\u884C\u9AD8\u5EA6\u5747\u5206", disabled: readonly, onClick: props.tableApi.distributeRows, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "table", label: "\u5206\u5E03\u5217", title: "\u5404\u5217\u5BBD\u5EA6\u5747\u5206", disabled: readonly, onClick: props.tableApi.distributeColumns, small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u81EA\u52A8\u8C03\u6574", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "select", label: "\u6839\u636E\u5185\u5BB9", title: "\u81EA\u52A8\u8C03\u6574\uFF1A\u6839\u636E\u5185\u5BB9\u8C03\u6574\u8868\u683C\uFF08\u6E05\u9664\u56FA\u5B9A\u5217\u5BBD\uFF09", disabled: readonly, onClick: () => props.tableApi.autoFit("content"), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "readingMode", label: "\u6839\u636E\u7A97\u53E3", title: "\u81EA\u52A8\u8C03\u6574\uFF1A\u6839\u636E\u7A97\u53E3\u8C03\u6574\u8868\u683C\uFF08\u5747\u5206\u53EF\u7528\u5BBD\u5EA6\uFF09", disabled: readonly, onClick: () => props.tableApi.autoFit("window"), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "table", label: "\u56FA\u5B9A\u5217\u5BBD", title: "\u81EA\u52A8\u8C03\u6574\uFF1A\u56FA\u5B9A\u5217\u5BBD\uFF08\u5747\u5206\u5F53\u524D\u8868\u683C\u5BBD\u5EA6\uFF09", disabled: readonly, onClick: () => props.tableApi.autoFit("fixed"), small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u5BF9\u9F50\u65B9\u5F0F", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "alignLeft", label: "\u9876\u7AEF\u5DE6\u5BF9\u9F50", disabled: readonly, onClick: () => {
            props.tableApi.setCellVerticalAlign("top");
            props.tableApi.setCellTextAlign("left");
          }, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "alignCenter", label: "\u9876\u7AEF\u5C45\u4E2D", disabled: readonly, onClick: () => {
            props.tableApi.setCellVerticalAlign("top");
            props.tableApi.setCellTextAlign("center");
          }, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "alignRight", label: "\u9876\u7AEF\u53F3\u5BF9\u9F50", disabled: readonly, onClick: () => {
            props.tableApi.setCellVerticalAlign("top");
            props.tableApi.setCellTextAlign("right");
          }, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "alignJustify", label: "\u4E2D\u90E8\u4E24\u7AEF\u5BF9\u9F50", disabled: readonly, onClick: () => {
            props.tableApi.setCellVerticalAlign("middle");
            props.tableApi.setCellTextAlign("justify");
          }, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "alignLeft", label: "\u5E95\u7AEF\u5DE6\u5BF9\u9F50", disabled: readonly, onClick: () => {
            props.tableApi.setCellVerticalAlign("bottom");
            props.tableApi.setCellTextAlign("left");
          }, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "alignCenter", label: "\u5E95\u7AEF\u5C45\u4E2D", disabled: readonly, onClick: () => {
            props.tableApi.setCellVerticalAlign("bottom");
            props.tableApi.setCellTextAlign("center");
          }, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "textCase", label: "\u6587\u5B57\u65B9\u5411", title: "\u5355\u5143\u683C\u6587\u5B57\u65B9\u5411\uFF1A\u6C34\u5E73 / \u5782\u76F4\uFF08sidecar \u504F\u597D\uFF09", disabled: readonly, onClick: props.tableApi.cycleTextDirection, small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u6570\u636E", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "table", label: "\u91CD\u590D\u6807\u9898\u884C", title: "\u5728\u5404\u9875\u9876\u7AEF\u4EE5\u6807\u9898\u884C\u5F62\u5F0F\u91CD\u590D\u51FA\u73B0", disabled: readonly, onClick: props.tableApi.toggleHeaderRepeat, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "sort", label: "\u6392\u5E8F\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09", disabled: true, onClick: () => {
          }, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "paragraphMarks", label: "\u8F6C\u6362\u4E3A\u6587\u672C\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09", disabled: true, onClick: () => {
          }, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "edit", label: "\u516C\u5F0F fx\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09", disabled: true, onClick: () => {
          }, small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u8868\u683C\u5C5E\u6027", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "table", label: "\u5C5E\u6027", title: "\u6253\u5F00\u8868\u683C\u5C5E\u6027\u5BF9\u8BDD\u6846\uFF08\u8868\u683C/\u884C/\u5217/\u5355\u5143\u683C/\u66FF\u4EE3\u6587\u5B57\uFF09", disabled: readonly, onClick: props.tableApi.onOpenProperties, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "eye", label: "\u67E5\u770B\u7F51\u683C\u7EBF", title: "\u65E0\u8FB9\u6846\u8868\u683C\u663E\u793A\u7F51\u683C\u7EBF\uFF08\u4EC5\u7F16\u8F91\u89C6\u56FE\uFF09", active: props.tableApi.showGridlines, onClick: props.tableApi.onToggleGridlines, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "new", label: "\u9AD8\u5EA6 1cm", title: "\u884C\u9AD8\u8BBE\u4E3A 1cm\uFF08\u7EA6 28.35pt\uFF09", disabled: readonly, onClick: () => props.tableApi.setRowHeightPt(28.35), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "close", label: "\u9AD8\u5EA6\u81EA\u52A8", title: "\u6E05\u9664\u6307\u5B9A\u884C\u9AD8", disabled: readonly, onClick: () => props.tableApi.setRowHeightPt(null), small: true })
        ] }) })
      ] }),
      tab === "design" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u6587\u6863\u4E3B\u9898\uFF08\u6807\u9898/\u94FE\u63A5\u5F3A\u8C03\u8272\uFF09", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-insert-row", children: DESIGN_PRESETS.map((preset) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          WIconButton,
          {
            icon: "highlight",
            label: preset.label,
            title: `\u6587\u6863\u4E3B\u9898\uFF1A${preset.label}\uFF08\u5199\u5165 preamble #show heading/link \u89C4\u5219\uFF09`,
            active: props.designId === preset.id,
            colorDot: preset.headingColor,
            disabled: readonly,
            onClick: () => props.onApplyDesign(preset.id),
            small: true
          },
          preset.id
        )) }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u5916\u89C2\u76AE\u80A4", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-placeholder-ribbon", style: { maxWidth: 460 }, children: "\u6DB2\u6001\u73BB\u7483\u6D45\u8272 / \u6DF1\u8272\u76AE\u80A4\u5728\u300C\u6587\u4EF6 \u2192 \u9009\u9879 \u2192 \u5916\u89C2\u4E0E\u754C\u9762\u300D\u5207\u6362\uFF1B\u968F\u4E3B\u9898 token \u7ACB\u5373\u751F\u6548\u3001\u91CD\u542F\u4E0D\u95EA\u3002" }) })
      ] }),
      tab === "layout" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u9875\u9762\u8BBE\u7F6E", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-insert-row", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
          "button",
          {
            type: "button",
            className: "w-dropdown-btn w-pagesetup-btn",
            title: "\u6253\u5F00\u9875\u9762\u8BBE\u7F6E\u5BF9\u8BDD\u6846\uFF08\u9875\u8FB9\u8DDD / \u7EB8\u5F20 / \u5E03\u5C40 / \u6587\u6863\u7F51\u683C\uFF09",
            disabled: readonly,
            onClick: props.onOpenPageSetup,
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WordIcon, { name: "document", size: 18 }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: "\u9875\u9762\u8BBE\u7F6E\u2026" })
            ]
          }
        ) }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u5FEB\u6377\u7EB8\u5F20 / \u65B9\u5411", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "document", label: "A4", title: "\u7EB8\u5F20 A4", disabled: readonly, onClick: () => props.onApplyLayout({ paper: "a4" }), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "document", label: "B5", title: "\u7EB8\u5F20 B5", disabled: readonly, onClick: () => props.onApplyLayout({ paper: "b5" }), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "document", label: "Letter", title: "\u7EB8\u5F20 Letter", disabled: readonly, onClick: () => props.onApplyLayout({ paper: "letter" }), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "edit", label: "\u7EB5\u5411", title: "\u7EB5\u5411\uFF08flipped: false\uFF09", disabled: readonly, onClick: () => props.onApplyLayout({ flipped: false }), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "review", label: "\u6A2A\u5411", title: "\u6A2A\u5411\uFF08flipped: true\uFF09", disabled: readonly, onClick: () => props.onApplyLayout({ flipped: true }), small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u9875\u8FB9\u8DDD", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "document", label: "2cm", title: "\u9875\u8FB9\u8DDD 2cm", disabled: readonly, onClick: () => props.onApplyLayout({ marginX: 2, marginY: 2 }), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "document", label: "2.54cm", title: "\u9875\u8FB9\u8DDD 2.54cm\uFF08Word \u5E38\u7528\uFF09", disabled: readonly, onClick: () => props.onApplyLayout({ marginX: 2.54, marginY: 2.54 }), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "document", label: "3cm", title: "\u9875\u8FB9\u8DDD 3cm", disabled: readonly, onClick: () => props.onApplyLayout({ marginX: 3, marginY: 3 }), small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u5206\u680F", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "table", label: "1\u680F", title: "\u5355\u680F", disabled: readonly, onClick: () => props.onApplyLayout({ columns: 1 }), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "table", label: "2\u680F", title: "\u4E24\u680F\uFF08#set page(columns: 2)\uFF09", disabled: readonly, onClick: () => props.onApplyLayout({ columns: 2 }), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "table", label: "3\u680F", title: "\u4E09\u680F\uFF08#set page(columns: 3)\uFF09", disabled: readonly, onClick: () => props.onApplyLayout({ columns: 3 }), small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u6BB5\u843D", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "edit", label: "\u7F29\u8FDB0", title: "\u9996\u884C\u7F29\u8FDB 0em", disabled: readonly, onClick: () => props.onApplyLayout({ firstLineIndentEm: 0 }), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "edit", label: "\u7F29\u8FDB2em", title: "\u9996\u884C\u7F29\u8FDB 2em\uFF08\u9ED8\u8BA4\uFF09", disabled: readonly, onClick: () => props.onApplyLayout({ firstLineIndentEm: 2 }), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "lineSpacing", label: "\u6BB5\u8DDD0.8", title: "\u6BB5\u843D\u95F4\u8DDD 0.8em", disabled: readonly, onClick: () => props.onApplyLayout({ parSpacingEm: 0.8 }), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "lineSpacing", label: "\u6BB5\u8DDD1.2", title: "\u6BB5\u843D\u95F4\u8DDD 1.2em", disabled: readonly, onClick: () => props.onApplyLayout({ parSpacingEm: 1.2 }), small: true })
        ] }) })
      ] }),
      tab === "references" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u76EE\u5F55", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "table", label: "\u81EA\u52A8\u76EE\u5F551", title: "\u63D2\u5165\u81EA\u52A8\u76EE\u5F55 1\uFF08\u6807\u9898\u300C\u76EE\u5F55\u300D+ \u4E09\u7EA7\u6DF1\u5EA6 + \u81EA\u52A8\u7F29\u8FDB \u2192 #outline\uFF09", disabled: readonly, onClick: () => props.onInsertTocStyle("auto1"), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "table", label: "\u81EA\u52A8\u76EE\u5F552", title: "\u63D2\u5165\u81EA\u52A8\u76EE\u5F55 2\uFF08\u65E0\u6807\u9898 + \u4E24\u7EA7\u6DF1\u5EA6 + 1em \u7F29\u8FDB \u2192 #outline\uFF09", disabled: readonly, onClick: () => props.onInsertTocStyle("auto2"), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "edit", label: "\u81EA\u5B9A\u4E49\u76EE\u5F55", title: "\u81EA\u5B9A\u4E49\u76EE\u5F55\uFF08\u6807\u9898 / \u6DF1\u5EA6 / \u7F29\u8FDB\uFF09", disabled: readonly, onClick: () => props.onInsertTocStyle("custom"), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "close", label: "\u5220\u9664\u76EE\u5F55", title: "\u5220\u9664\u6587\u6863\u4E2D\u7684\u76EE\u5F55", disabled: readonly, onClick: props.onRemoveToc, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "launcher", label: "\u76EE\u5F55\u5E93", title: "\u5C1A\u672A\u5B9E\u73B0\uFF1A\u4FDD\u5B58\u5230\u76EE\u5F55\u5E93\uFF08\u6837\u5F0F\u5305\u6A21\u5757\u540E\u7EED\u7248\u672C\u63D0\u4F9B\uFF09", disabled: true, onClick: () => {
          }, small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u811A\u6CE8", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-insert-row", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "comment", label: "\u63D2\u5165\u811A\u6CE8", title: "\u63D2\u5165\u811A\u6CE8\uFF08#footnote\uFF09", disabled: readonly, onClick: props.onInsertFootnote, small: true }) }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u9898\u6CE8\u4E0E\u4EA4\u53C9\u5F15\u7528", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "document", label: "\u9898\u6CE8", title: "\u4E3A\u9009\u4E2D\u7684\u56FE\u7247\u6DFB\u52A0\u9898\u6CE8", disabled: readonly || !editor?.isActive("image"), onClick: props.onImageCaption, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "arrowRight", label: "\u4EA4\u53C9\u5F15\u7528", title: "\u63D2\u5165\u5BF9\u6807\u9898\u7684\u4EA4\u53C9\u5F15\u7528\uFF08@h-N\uFF09", disabled: readonly, onClick: props.onInsertCrossRef, small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u53C2\u8003\u6587\u732E", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-insert-row", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "review", label: "\u53C2\u8003\u6587\u732E", title: "\u63D2\u5165\u53C2\u8003\u6587\u732E\uFF08\u57FA\u7840\uFF1A\u624B\u52A8\u6761\u76EE\uFF1B\u590D\u6742\u6587\u732E\u5E93\u540E\u7EED\u7248\u672C\uFF09", disabled: readonly, onClick: props.onInsertBibliography, small: true }) }) })
      ] }),
      tab === "review" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u6279\u6CE8", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-insert-row", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "comment", label: "\u65B0\u5EFA\u6279\u6CE8", title: "\u65B0\u5EFA\u6279\u6CE8 (Ctrl+Alt+M)", disabled: readonly, onClick: props.onAddComment, small: true }) }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u4FEE\u8BA2", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "review", label: "\u4FEE\u8BA2\u5F00\u5173", title: "\u4FEE\u8BA2\u5F00\u5173\uFF1A\u5BA1\u9605\u6A21\u5F0F\u53EF\u7F16\u8F91\u5E76\u8BB0\u5F55\u6539\u52A8 (Ctrl+Shift+E)", active: mode === "review", disabled: readonly, onClick: () => props.onModeChange(mode === "review" ? "edit" : "review"), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "edit", label: "\u7F16\u8F91\u6A21\u5F0F", title: "\u7F16\u8F91\u6A21\u5F0F", active: mode === "edit", onClick: () => props.onModeChange("edit"), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "eye", label: "\u67E5\u770B\u6A21\u5F0F", title: "\u67E5\u770B\u6A21\u5F0F\uFF08\u53EA\u8BFB\uFF09", active: mode === "view", onClick: () => props.onModeChange("view"), small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u4FEE\u8BA2\u5904\u7406", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "check", label: "\u5168\u90E8\u63A5\u53D7", title: "\u5168\u90E8\u63A5\u53D7\u4FEE\u8BA2", disabled: readonly, onClick: props.onAcceptAllSuggestions, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "close", label: "\u5168\u90E8\u62D2\u7EDD", title: "\u5168\u90E8\u62D2\u7EDD\u4FEE\u8BA2", disabled: readonly, onClick: props.onRejectAllSuggestions, small: true })
        ] }) })
      ] }),
      tab === "view" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u663E\u793A", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "readingMode", label: "\u5BFC\u822A\u9762\u677F", title: "\u5BFC\u822A\u9762\u677F\uFF08\u6807\u9898/\u9875\u9762\u7F29\u7565\u56FE/\u7ED3\u679C\uFF09", active: props.showNav, onClick: props.onToggleNav, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "paragraphMarks", label: "\u6807\u5C3A", title: "\u6807\u5C3A", active: props.showRuler, onClick: props.onToggleRuler, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "table", label: "\u7F51\u683C", title: "\u753B\u5E03\u7F51\u683C\u7EBF", active: props.showGrid, onClick: props.onToggleGrid, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "eye", label: "\u7F16\u8BD1\u7ED3\u679C", title: "\u53F3\u4FA7\u7F16\u8BD1\u7ED3\u679C\u9762\u677F\uFF08\u4FDD\u7559\uFF0C\u9636\u6BB5 B \u4E0D\u5220\u9664\uFF09", active: props.showPreview, onClick: props.onTogglePreview, small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "launcher", label: "\u5168\u5C4F", title: "\u5168\u5C4F / \u4E13\u6CE8\u6A21\u5F0F", onClick: props.onToggleFullscreen, small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u771F\u5B9E\u6E32\u67D3\uFF08\u9636\u6BB5 B \u539F\u578B\uFF09", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "eye", label: "\u5206\u9875\u9884\u89C8", title: "\u53EA\u8BFB\u5206\u9875\u9884\u89C8\uFF1A\u4EC5\u663E\u793A Typst \u771F\u5B9E\u6392\u7248\u9875\u9762\uFF08\u4E0E\u7F16\u8F91\u6001\u4E92\u65A5\uFF09", active: props.renderMode === "pages", onClick: () => props.onRenderModeChange("pages"), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "close", label: "\u5173\u95ED", title: "\u5173\u95ED\u5206\u9875\u9884\u89C8\uFF0C\u56DE\u5230\u5355\u5C42\u7F16\u8F91\u89C6\u56FE", active: props.renderMode === "off", onClick: () => props.onRenderModeChange("off"), small: true })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u7F29\u653E", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "zoomOut", label: "\u7F29\u5C0F", title: "\u7F29\u5C0F 10%", onClick: () => props.onZoomChange(Math.max(50, props.zoom - 10)), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "document", label: "100%", title: "\u7F29\u653E\u5230 100%", active: props.zoom === 100, onClick: () => props.onZoomChange(100), small: true }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "zoomIn", label: "\u653E\u5927", title: "\u653E\u5927 10%", onClick: () => props.onZoomChange(Math.min(200, props.zoom + 10)), small: true })
        ] }) })
      ] }),
      tab === "help" && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: "\u5E2E\u52A9", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-insert-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "help", label: "\u5FEB\u901F\u4E0A\u624B", title: "\u6253\u5F00 TypDoc \u5E2E\u52A9\u4E0E\u5FEB\u6377\u952E", onClick: props.onOpenHelp, small: true }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "select", label: "\u5FEB\u6377\u952E", title: "\u5FEB\u6377\u952E\u901F\u67E5", onClick: props.onOpenShortcuts, small: true }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "openExternal", label: "\u9879\u76EE\u6587\u6863", title: "\u5728\u6D4F\u89C8\u5668\u4E2D\u6253\u5F00\u9879\u76EE README", onClick: props.onOpenDocs, small: true }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WIconButton, { icon: "comment", label: "\u53CD\u9988\u95EE\u9898", title: "\u5728 GitHub \u63D0\u4EA4\u53CD\u9988", onClick: props.onOpenFeedback, small: true })
      ] }) }),
      ["draw", "mailings"].includes(tab) && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(WGroup, { name: TABS.find((t) => t.key === tab)?.label ?? "", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-placeholder-ribbon", children: [
        "\u672C\u9009\u9879\u5361\u5C1A\u672A\u5B9E\u73B0\uFF08\u4EC5\u4FDD\u7559\u5165\u53E3\u5360\u4F4D\uFF09\uFF1B\u5F53\u524D\u53EF\u7528\uFF1A\u5F00\u59CB / \u63D2\u5165 / \u8BBE\u8BA1 / \u5E03\u5C40 / \u5F15\u7528 / \u5BA1\u9605 / \u89C6\u56FE / \u5E2E\u52A9",
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "w-placeholder-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", onClick: () => onTabChange("home"), children: "\u8FD4\u56DE\u300C\u5F00\u59CB\u300D\u9009\u9879\u5361" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", disabled: true, title: "\u5C1A\u672A\u5B9E\u73B0\uFF1A\u8BE5\u9009\u9879\u5361\u529F\u80FD", children: "\u66F4\u591A\u529F\u80FD\uFF08\u5C1A\u672A\u5B9E\u73B0\uFF09" })
        ] })
      ] }) })
    ] })
  ] });
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  React,
  Ribbon,
  renderToStaticMarkup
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

react-dom/cjs/react-dom-server-legacy.node.production.min.js:
  (**
   * @license React
   * react-dom-server-legacy.node.production.min.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react-dom/cjs/react-dom-server.node.production.min.js:
  (**
   * @license React
   * react-dom-server.node.production.min.js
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
