#!/usr/bin/env node
import { createRequire as __excalideckCreateRequire } from "node:module";
const require = __excalideckCreateRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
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

// <define:import.meta.env>
var define_import_meta_env_default;
var init_define_import_meta_env = __esm({
  "<define:import.meta.env>"() {
    define_import_meta_env_default = {};
  }
});

// node_modules/.pnpm/es6-promise-pool@2.5.0/node_modules/es6-promise-pool/es6-promise-pool.js
var require_es6_promise_pool = __commonJS({
  "node_modules/.pnpm/es6-promise-pool@2.5.0/node_modules/es6-promise-pool/es6-promise-pool.js"(exports, module) {
    init_define_import_meta_env();
    (function(root, factory) {
      if (typeof define === "function" && define.amd) {
        define([], factory);
      } else if (typeof exports === "object") {
        module.exports = factory();
      } else {
        root.PromisePool = factory();
        root.promisePool = root.PromisePool;
      }
    })(exports, function() {
      "use strict";
      var EventTarget = function() {
        this._listeners = {};
      };
      EventTarget.prototype.addEventListener = function(type, listener) {
        this._listeners[type] = this._listeners[type] || [];
        if (this._listeners[type].indexOf(listener) < 0) {
          this._listeners[type].push(listener);
        }
      };
      EventTarget.prototype.removeEventListener = function(type, listener) {
        if (this._listeners[type]) {
          var p = this._listeners[type].indexOf(listener);
          if (p >= 0) {
            this._listeners[type].splice(p, 1);
          }
        }
      };
      EventTarget.prototype.dispatchEvent = function(evt) {
        if (this._listeners[evt.type] && this._listeners[evt.type].length) {
          var listeners = this._listeners[evt.type].slice();
          for (var i = 0, l2 = listeners.length; i < l2; ++i) {
            listeners[i].call(this, evt);
          }
        }
      };
      var isGenerator = function(func) {
        return typeof func.constructor === "function" && func.constructor.name === "GeneratorFunction";
      };
      var functionToIterator = function(func) {
        return {
          next: function() {
            var promise = func();
            return promise ? { value: promise } : { done: true };
          }
        };
      };
      var promiseToIterator = function(promise) {
        var called = false;
        return {
          next: function() {
            if (called) {
              return { done: true };
            }
            called = true;
            return { value: promise };
          }
        };
      };
      var toIterator = function(obj, Promise2) {
        var type = typeof obj;
        if (type === "object") {
          if (typeof obj.next === "function") {
            return obj;
          }
          if (typeof obj.then === "function") {
            return promiseToIterator(obj);
          }
        }
        if (type === "function") {
          return isGenerator(obj) ? obj() : functionToIterator(obj);
        }
        return promiseToIterator(Promise2.resolve(obj));
      };
      var PromisePoolEvent = function(target, type, data) {
        this.target = target;
        this.type = type;
        this.data = data;
      };
      var PromisePool = function(source, concurrency, options) {
        EventTarget.call(this);
        if (typeof concurrency !== "number" || Math.floor(concurrency) !== concurrency || concurrency < 1) {
          throw new Error("Invalid concurrency");
        }
        this._concurrency = concurrency;
        this._options = options || {};
        this._options.promise = this._options.promise || Promise;
        this._iterator = toIterator(source, this._options.promise);
        this._done = false;
        this._size = 0;
        this._promise = null;
        this._callbacks = null;
      };
      PromisePool.prototype = new EventTarget();
      PromisePool.prototype.constructor = PromisePool;
      PromisePool.prototype.concurrency = function(value) {
        if (typeof value !== "undefined") {
          this._concurrency = value;
          if (this.active()) {
            this._proceed();
          }
        }
        return this._concurrency;
      };
      PromisePool.prototype.size = function() {
        return this._size;
      };
      PromisePool.prototype.active = function() {
        return !!this._promise;
      };
      PromisePool.prototype.promise = function() {
        return this._promise;
      };
      PromisePool.prototype.start = function() {
        var that = this;
        var Promise2 = this._options.promise;
        this._promise = new Promise2(function(resolve, reject) {
          that._callbacks = {
            reject,
            resolve
          };
          that._proceed();
        });
        return this._promise;
      };
      PromisePool.prototype._fireEvent = function(type, data) {
        this.dispatchEvent(new PromisePoolEvent(this, type, data));
      };
      PromisePool.prototype._settle = function(error) {
        if (error) {
          this._callbacks.reject(error);
        } else {
          this._callbacks.resolve();
        }
        this._promise = null;
        this._callbacks = null;
      };
      PromisePool.prototype._onPooledPromiseFulfilled = function(promise, result) {
        this._size--;
        if (this.active()) {
          this._fireEvent("fulfilled", {
            promise,
            result
          });
          this._proceed();
        }
      };
      PromisePool.prototype._onPooledPromiseRejected = function(promise, error) {
        this._size--;
        if (this.active()) {
          this._fireEvent("rejected", {
            promise,
            error
          });
          this._settle(error || new Error("Unknown error"));
        }
      };
      PromisePool.prototype._trackPromise = function(promise) {
        var that = this;
        promise.then(function(result) {
          that._onPooledPromiseFulfilled(promise, result);
        }, function(error) {
          that._onPooledPromiseRejected(promise, error);
        })["catch"](function(err) {
          that._settle(new Error("Promise processing failed: " + err));
        });
      };
      PromisePool.prototype._proceed = function() {
        if (!this._done) {
          var result = { done: false };
          while (this._size < this._concurrency && !(result = this._iterator.next()).done) {
            this._size++;
            this._trackPromise(result.value);
          }
          this._done = result === null || !!result.done;
        }
        if (this._done && this._size === 0) {
          this._settle();
        }
      };
      PromisePool.PromisePoolEvent = PromisePoolEvent;
      PromisePool.PromisePool = PromisePool;
      return PromisePool;
    });
  }
});

// node_modules/.pnpm/@braintree+sanitize-url@6.0.2/node_modules/@braintree/sanitize-url/dist/index.js
var require_dist = __commonJS({
  "node_modules/.pnpm/@braintree+sanitize-url@6.0.2/node_modules/@braintree/sanitize-url/dist/index.js"(exports) {
    "use strict";
    init_define_import_meta_env();
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.sanitizeUrl = void 0;
    var invalidProtocolRegex = /^([^\w]*)(javascript|data|vbscript)/im;
    var htmlEntitiesRegex = /&#(\w+)(^\w|;)?/g;
    var htmlCtrlEntityRegex = /&(newline|tab);/gi;
    var ctrlCharactersRegex = /[\u0000-\u001F\u007F-\u009F\u2000-\u200D\uFEFF]/gim;
    var urlSchemeRegex = /^.+(:|&colon;)/gim;
    var relativeFirstCharacters = [".", "/"];
    function isRelativeUrlWithoutProtocol(url) {
      return relativeFirstCharacters.indexOf(url[0]) > -1;
    }
    function decodeHtmlCharacters(str) {
      return str.replace(htmlEntitiesRegex, function(match, dec) {
        return String.fromCharCode(dec);
      });
    }
    function sanitizeUrl2(url) {
      var sanitizedUrl = decodeHtmlCharacters(url || "").replace(htmlCtrlEntityRegex, "").replace(ctrlCharactersRegex, "").trim();
      if (!sanitizedUrl) {
        return "about:blank";
      }
      if (isRelativeUrlWithoutProtocol(sanitizedUrl)) {
        return sanitizedUrl;
      }
      var urlSchemeParseResults = sanitizedUrl.match(urlSchemeRegex);
      if (!urlSchemeParseResults) {
        return sanitizedUrl;
      }
      var urlScheme = urlSchemeParseResults[0];
      if (invalidProtocolRegex.test(urlScheme)) {
        return "about:blank";
      }
      return sanitizedUrl;
    }
    exports.sanitizeUrl = sanitizeUrl2;
  }
});

// node_modules/.pnpm/lodash.throttle@4.1.1/node_modules/lodash.throttle/index.js
var require_lodash = __commonJS({
  "node_modules/.pnpm/lodash.throttle@4.1.1/node_modules/lodash.throttle/index.js"(exports, module) {
    init_define_import_meta_env();
    var FUNC_ERROR_TEXT = "Expected a function";
    var NAN = 0 / 0;
    var symbolTag = "[object Symbol]";
    var reTrim = /^\s+|\s+$/g;
    var reIsBadHex = /^[-+]0x[0-9a-f]+$/i;
    var reIsBinary = /^0b[01]+$/i;
    var reIsOctal = /^0o[0-7]+$/i;
    var freeParseInt = parseInt;
    var freeGlobal = typeof global == "object" && global && global.Object === Object && global;
    var freeSelf = typeof self == "object" && self && self.Object === Object && self;
    var root = freeGlobal || freeSelf || Function("return this")();
    var objectProto = Object.prototype;
    var objectToString = objectProto.toString;
    var nativeMax = Math.max;
    var nativeMin = Math.min;
    var now = function() {
      return root.Date.now();
    };
    function debounce(func, wait, options) {
      var lastArgs, lastThis, maxWait, result, timerId, lastCallTime, lastInvokeTime = 0, leading = false, maxing = false, trailing = true;
      if (typeof func != "function") {
        throw new TypeError(FUNC_ERROR_TEXT);
      }
      wait = toNumber(wait) || 0;
      if (isObject(options)) {
        leading = !!options.leading;
        maxing = "maxWait" in options;
        maxWait = maxing ? nativeMax(toNumber(options.maxWait) || 0, wait) : maxWait;
        trailing = "trailing" in options ? !!options.trailing : trailing;
      }
      function invokeFunc(time) {
        var args = lastArgs, thisArg = lastThis;
        lastArgs = lastThis = void 0;
        lastInvokeTime = time;
        result = func.apply(thisArg, args);
        return result;
      }
      function leadingEdge(time) {
        lastInvokeTime = time;
        timerId = setTimeout(timerExpired, wait);
        return leading ? invokeFunc(time) : result;
      }
      function remainingWait(time) {
        var timeSinceLastCall = time - lastCallTime, timeSinceLastInvoke = time - lastInvokeTime, result2 = wait - timeSinceLastCall;
        return maxing ? nativeMin(result2, maxWait - timeSinceLastInvoke) : result2;
      }
      function shouldInvoke(time) {
        var timeSinceLastCall = time - lastCallTime, timeSinceLastInvoke = time - lastInvokeTime;
        return lastCallTime === void 0 || timeSinceLastCall >= wait || timeSinceLastCall < 0 || maxing && timeSinceLastInvoke >= maxWait;
      }
      function timerExpired() {
        var time = now();
        if (shouldInvoke(time)) {
          return trailingEdge(time);
        }
        timerId = setTimeout(timerExpired, remainingWait(time));
      }
      function trailingEdge(time) {
        timerId = void 0;
        if (trailing && lastArgs) {
          return invokeFunc(time);
        }
        lastArgs = lastThis = void 0;
        return result;
      }
      function cancel() {
        if (timerId !== void 0) {
          clearTimeout(timerId);
        }
        lastInvokeTime = 0;
        lastArgs = lastCallTime = lastThis = timerId = void 0;
      }
      function flush() {
        return timerId === void 0 ? result : trailingEdge(now());
      }
      function debounced() {
        var time = now(), isInvoking = shouldInvoke(time);
        lastArgs = arguments;
        lastThis = this;
        lastCallTime = time;
        if (isInvoking) {
          if (timerId === void 0) {
            return leadingEdge(lastCallTime);
          }
          if (maxing) {
            timerId = setTimeout(timerExpired, wait);
            return invokeFunc(lastCallTime);
          }
        }
        if (timerId === void 0) {
          timerId = setTimeout(timerExpired, wait);
        }
        return result;
      }
      debounced.cancel = cancel;
      debounced.flush = flush;
      return debounced;
    }
    function throttle2(func, wait, options) {
      var leading = true, trailing = true;
      if (typeof func != "function") {
        throw new TypeError(FUNC_ERROR_TEXT);
      }
      if (isObject(options)) {
        leading = "leading" in options ? !!options.leading : leading;
        trailing = "trailing" in options ? !!options.trailing : trailing;
      }
      return debounce(func, wait, {
        "leading": leading,
        "maxWait": wait,
        "trailing": trailing
      });
    }
    function isObject(value) {
      var type = typeof value;
      return !!value && (type == "object" || type == "function");
    }
    function isObjectLike(value) {
      return !!value && typeof value == "object";
    }
    function isSymbol(value) {
      return typeof value == "symbol" || isObjectLike(value) && objectToString.call(value) == symbolTag;
    }
    function toNumber(value) {
      if (typeof value == "number") {
        return value;
      }
      if (isSymbol(value)) {
        return NAN;
      }
      if (isObject(value)) {
        var other = typeof value.valueOf == "function" ? value.valueOf() : value;
        value = isObject(other) ? other + "" : other;
      }
      if (typeof value != "string") {
        return value === 0 ? value : +value;
      }
      value = value.replace(reTrim, "");
      var isBinary = reIsBinary.test(value);
      return isBinary || reIsOctal.test(value) ? freeParseInt(value.slice(2), isBinary ? 2 : 8) : reIsBadHex.test(value) ? NAN : +value;
    }
    module.exports = throttle2;
  }
});

// cli/excalideck.ts
init_define_import_meta_env();
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// packages/element/src/index.ts
init_define_import_meta_env();

// packages/element/src/sceneElements.ts
init_define_import_meta_env();

// packages/common/src/index.ts
init_define_import_meta_env();

// packages/common/src/binary-heap.ts
init_define_import_meta_env();
var BinaryHeap = class {
  constructor(scoreFunction) {
    this.scoreFunction = scoreFunction;
  }
  content = [];
  sinkDown(idx) {
    const node = this.content[idx];
    const nodeScore = this.scoreFunction(node);
    while (idx > 0) {
      const parentN = (idx + 1 >> 1) - 1;
      const parent = this.content[parentN];
      if (nodeScore < this.scoreFunction(parent)) {
        this.content[idx] = parent;
        idx = parentN;
      } else {
        break;
      }
    }
    this.content[idx] = node;
  }
  bubbleUp(idx) {
    const length = this.content.length;
    const node = this.content[idx];
    const score = this.scoreFunction(node);
    while (true) {
      const child1N = (idx + 1 << 1) - 1;
      const child2N = child1N + 1;
      let smallestIdx = idx;
      let smallestScore = score;
      if (child1N < length) {
        const child1Score = this.scoreFunction(this.content[child1N]);
        if (child1Score < smallestScore) {
          smallestIdx = child1N;
          smallestScore = child1Score;
        }
      }
      if (child2N < length) {
        const child2Score = this.scoreFunction(this.content[child2N]);
        if (child2Score < smallestScore) {
          smallestIdx = child2N;
        }
      }
      if (smallestIdx === idx) {
        break;
      }
      this.content[idx] = this.content[smallestIdx];
      idx = smallestIdx;
    }
    this.content[idx] = node;
  }
  push(node) {
    this.content.push(node);
    this.sinkDown(this.content.length - 1);
  }
  pop() {
    if (this.content.length === 0) {
      return null;
    }
    const result = this.content[0];
    const end = this.content.pop();
    if (this.content.length > 0) {
      this.content[0] = end;
      this.bubbleUp(0);
    }
    return result;
  }
  remove(node) {
    if (this.content.length === 0) {
      return;
    }
    const i = this.content.indexOf(node);
    const end = this.content.pop();
    if (i < this.content.length) {
      this.content[i] = end;
      if (this.scoreFunction(end) < this.scoreFunction(node)) {
        this.sinkDown(i);
      } else {
        this.bubbleUp(i);
      }
    }
  }
  size() {
    return this.content.length;
  }
  rescoreElement(node) {
    this.sinkDown(this.content.indexOf(node));
  }
};

// packages/common/src/bounds.ts
init_define_import_meta_env();

// packages/math/src/index.ts
init_define_import_meta_env();

// packages/math/src/angle.ts
init_define_import_meta_env();

// packages/math/src/utils.ts
init_define_import_meta_env();
var PRECISION = 1e-4;
var clamp = (value, min, max) => {
  return Math.min(Math.max(value, min), max);
};
var isFiniteNumber = (value) => {
  return typeof value === "number" && Number.isFinite(value);
};

// packages/math/src/angle.ts
var normalizeRadians = (angle2) => angle2 < 0 ? angle2 % (2 * Math.PI) + 2 * Math.PI : angle2 % (2 * Math.PI);
function degreesToRadians(degrees) {
  return degrees * Math.PI / 180;
}
function radiansBetweenAngles(a2, min, max) {
  a2 = normalizeRadians(a2);
  min = normalizeRadians(min);
  max = normalizeRadians(max);
  if (min < max) {
    return a2 >= min && a2 <= max;
  }
  return a2 >= min || a2 <= max;
}
function radiansDifference(a2, b2) {
  a2 = normalizeRadians(a2);
  b2 = normalizeRadians(b2);
  let diff = a2 - b2;
  if (diff < -Math.PI) {
    diff = diff + 2 * Math.PI;
  } else if (diff > Math.PI) {
    diff = diff - 2 * Math.PI;
  }
  return Math.abs(diff);
}

// packages/math/src/curve.ts
init_define_import_meta_env();

// packages/math/src/point.ts
init_define_import_meta_env();

// packages/math/src/vector.ts
init_define_import_meta_env();
function vector(x, y, originX = 0, originY = 0) {
  return [x - originX, y - originY];
}
function vectorFromPoint(p, origin = [0, 0], threshold, defaultValue = [0, 1]) {
  const vec = vector(p[0] - origin[0], p[1] - origin[1]);
  if (threshold && vectorMagnitudeSq(vec) < threshold * threshold) {
    return defaultValue;
  }
  return vec;
}
function vectorCross(a2, b2) {
  return a2[0] * b2[1] - b2[0] * a2[1];
}
function vectorDot(a2, b2) {
  return a2[0] * b2[0] + a2[1] * b2[1];
}
function vectorAdd(a2, b2) {
  return [a2[0] + b2[0], a2[1] + b2[1]];
}
function vectorScale(v, scalar) {
  return vector(v[0] * scalar, v[1] * scalar);
}
function vectorMagnitudeSq(v) {
  return v[0] * v[0] + v[1] * v[1];
}
function vectorMagnitude(v) {
  return Math.sqrt(vectorMagnitudeSq(v));
}
var vectorNormalize = (v) => {
  const m = vectorMagnitude(v);
  if (m === 0) {
    return vector(0, 0);
  }
  return vector(v[0] / m, v[1] / m);
};
var vectorNormal = (v) => vector(v[1], -v[0]);

// packages/math/src/point.ts
function pointFrom(xOrCoords, y) {
  return typeof xOrCoords === "object" ? [xOrCoords.x, xOrCoords.y] : [xOrCoords, y];
}
function pointFromArray(numberArray) {
  return numberArray.length === 2 ? pointFrom(numberArray[0], numberArray[1]) : void 0;
}
function pointFromVector(v, offset = pointFrom(0, 0)) {
  return pointFrom(offset[0] + v[0], offset[1] + v[1]);
}
function isPoint(p) {
  return Array.isArray(p) && p.length === 2 && typeof p[0] === "number" && !isNaN(p[0]) && typeof p[1] === "number" && !isNaN(p[1]);
}
function pointsEqual(a2, b2, tolerance = PRECISION) {
  const abs = Math.abs;
  return abs(a2[0] - b2[0]) < tolerance && abs(a2[1] - b2[1]) < tolerance;
}
function pointRotateRads(point, center, angle2) {
  if (!angle2) {
    return point;
  }
  const [x, y] = point;
  const [cx, cy] = center;
  return pointFrom(
    (x - cx) * Math.cos(angle2) - (y - cy) * Math.sin(angle2) + cx,
    (x - cx) * Math.sin(angle2) + (y - cy) * Math.cos(angle2) + cy
  );
}
function pointTranslate(p, v = [0, 0]) {
  return pointFrom(p[0] + v[0], p[1] + v[1]);
}
function pointCenter(a2, b2) {
  return pointFrom((a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2);
}
function pointDistance(a2, b2) {
  return Math.hypot(b2[0] - a2[0], b2[1] - a2[1]);
}
function pointDistanceSq(a2, b2) {
  const xDiff = b2[0] - a2[0];
  const yDiff = b2[1] - a2[1];
  return xDiff * xDiff + yDiff * yDiff;
}
var pointScaleFromOrigin = (p, mid, multiplier) => pointTranslate(mid, vectorScale(vectorFromPoint(p, mid), multiplier));
var isPointWithinBounds = (p, q, r) => {
  return q[0] <= Math.max(p[0], r[0]) && q[0] >= Math.min(p[0], r[0]) && q[1] <= Math.max(p[1], r[1]) && q[1] >= Math.min(p[1], r[1]);
};

// packages/math/src/constants.ts
init_define_import_meta_env();
var LegendreGaussN24TValues = [
  -0.06405689286260563,
  0.06405689286260563,
  -0.1911188674736163,
  0.1911188674736163,
  -0.3150426796961634,
  0.3150426796961634,
  -0.4337935076260451,
  0.4337935076260451,
  -0.5454214713888396,
  0.5454214713888396,
  -0.6480936519369755,
  0.6480936519369755,
  -0.7401241915785544,
  0.7401241915785544,
  -0.820001985973903,
  0.820001985973903,
  -0.8864155270044011,
  0.8864155270044011,
  -0.9382745520027328,
  0.9382745520027328,
  -0.9747285559713095,
  0.9747285559713095,
  -0.9951872199970213,
  0.9951872199970213
];
var LegendreGaussN24CValues = [
  0.12793819534675216,
  0.12793819534675216,
  0.1258374563468283,
  0.1258374563468283,
  0.12167047292780339,
  0.12167047292780339,
  0.1155056680537256,
  0.1155056680537256,
  0.10744427011596563,
  0.10744427011596563,
  0.09761865210411388,
  0.09761865210411388,
  0.08619016153195327,
  0.08619016153195327,
  0.0733464814110803,
  0.0733464814110803,
  0.05929858491543678,
  0.05929858491543678,
  0.04427743881741981,
  0.04427743881741981,
  0.028531388628933663,
  0.028531388628933663,
  0.0123412297999872,
  0.0123412297999872
];

// packages/math/src/curve.ts
function curve(a2, b2, c, d) {
  return [a2, b2, c, d];
}
function solveWithAnalyticalJacobian(curve3, lineSegment2, t0, s0, tolerance = 1e-3, iterLimit = 10) {
  let error = Infinity;
  let iter = 0;
  while (error >= tolerance) {
    if (iter >= iterLimit) {
      return null;
    }
    const bt = 1 - t0;
    const bt2 = bt * bt;
    const bt3 = bt2 * bt;
    const t0_2 = t0 * t0;
    const t0_3 = t0_2 * t0;
    const bezierX = bt3 * curve3[0][0] + 3 * bt2 * t0 * curve3[1][0] + 3 * bt * t0_2 * curve3[2][0] + t0_3 * curve3[3][0];
    const bezierY = bt3 * curve3[0][1] + 3 * bt2 * t0 * curve3[1][1] + 3 * bt * t0_2 * curve3[2][1] + t0_3 * curve3[3][1];
    const lineX = lineSegment2[0][0] + s0 * (lineSegment2[1][0] - lineSegment2[0][0]);
    const lineY = lineSegment2[0][1] + s0 * (lineSegment2[1][1] - lineSegment2[0][1]);
    const fx = bezierX - lineX;
    const fy = bezierY - lineY;
    error = Math.abs(fx) + Math.abs(fy);
    if (error < tolerance) {
      break;
    }
    const dfx_dt = -3 * bt2 * curve3[0][0] + 3 * bt2 * curve3[1][0] - 6 * bt * t0 * curve3[1][0] - 3 * t0_2 * curve3[2][0] + 6 * bt * t0 * curve3[2][0] + 3 * t0_2 * curve3[3][0];
    const dfy_dt = -3 * bt2 * curve3[0][1] + 3 * bt2 * curve3[1][1] - 6 * bt * t0 * curve3[1][1] - 3 * t0_2 * curve3[2][1] + 6 * bt * t0 * curve3[2][1] + 3 * t0_2 * curve3[3][1];
    const dfx_ds = -(lineSegment2[1][0] - lineSegment2[0][0]);
    const dfy_ds = -(lineSegment2[1][1] - lineSegment2[0][1]);
    const det = dfx_dt * dfy_ds - dfx_ds * dfy_dt;
    if (Math.abs(det) < 1e-12) {
      return null;
    }
    const invDet = 1 / det;
    const dt = invDet * (dfy_ds * -fx - dfx_ds * -fy);
    const ds = invDet * (-dfy_dt * -fx + dfx_dt * -fy);
    t0 += dt;
    s0 += ds;
    iter += 1;
  }
  return [t0, s0];
}
var bezierEquation = (c, t) => pointFrom(
  (1 - t) ** 3 * c[0][0] + 3 * (1 - t) ** 2 * t * c[1][0] + 3 * (1 - t) * t ** 2 * c[2][0] + t ** 3 * c[3][0],
  (1 - t) ** 3 * c[0][1] + 3 * (1 - t) ** 2 * t * c[1][1] + 3 * (1 - t) * t ** 2 * c[2][1] + t ** 3 * c[3][1]
);
var initial_guesses = [
  [0.5, 0],
  [0.2, 0],
  [0.8, 0]
];
var calculate = ([t0, s0], l2, c, tolerance = 0.01, iterLimit = 4) => {
  const solution = solveWithAnalyticalJacobian(
    c,
    l2,
    t0,
    s0,
    tolerance,
    iterLimit
  );
  if (!solution) {
    return null;
  }
  const [t, s] = solution;
  if (t < 0 || t > 1 || s < 0 || s > 1) {
    return null;
  }
  return bezierEquation(c, t);
};
function curveIntersectLineSegment(c, l2, opts) {
  let solution = calculate(
    initial_guesses[0],
    l2,
    c,
    opts?.tolerance,
    opts?.iterLimit
  );
  if (solution) {
    return [solution];
  }
  solution = calculate(
    initial_guesses[1],
    l2,
    c,
    opts?.tolerance,
    opts?.iterLimit
  );
  if (solution) {
    return [solution];
  }
  solution = calculate(
    initial_guesses[2],
    l2,
    c,
    opts?.tolerance,
    opts?.iterLimit
  );
  if (solution) {
    return [solution];
  }
  return [];
}
function curveClosestParameter(c, p, tolerance = 1e-3) {
  const localMinimum = (min, max, f, e = tolerance) => {
    let m = min;
    let n = max;
    let k;
    while (n - m > e) {
      k = (n + m) / 2;
      if (f(k - e) < f(k + e)) {
        n = k;
      } else {
        m = k;
      }
    }
    return k;
  };
  const maxSteps = 30;
  let closestStep = 0;
  for (let min = Infinity, step = 0; step <= maxSteps; step++) {
    const d = pointDistance(p, bezierEquation(c, step / maxSteps));
    if (d < min) {
      min = d;
      closestStep = step;
    }
  }
  const t0 = Math.max((closestStep - 1) / maxSteps, 0);
  const t1 = Math.min((closestStep + 1) / maxSteps, 1);
  const param = localMinimum(
    t0,
    t1,
    (t) => pointDistance(p, bezierEquation(c, t))
  );
  return param ?? closestStep / maxSteps;
}
function curveClosestPoint(c, p, tolerance = 1e-3) {
  return bezierEquation(c, curveClosestParameter(c, p, tolerance));
}
function curvePointDistance(c, p, tolerance = 1e-3) {
  return pointDistance(p, curveClosestPoint(c, p, tolerance));
}
function isCurve(v) {
  return Array.isArray(v) && v.length === 4 && isPoint(v[0]) && isPoint(v[1]) && isPoint(v[2]) && isPoint(v[3]);
}
function curveTangent([p0, p1, p2, p3], t) {
  return vector(
    -3 * (1 - t) * (1 - t) * p0[0] + 3 * (1 - t) * (1 - t) * p1[0] - 6 * t * (1 - t) * p1[0] - 3 * t * t * p2[0] + 6 * t * (1 - t) * p2[0] + 3 * t * t * p3[0],
    -3 * (1 - t) * (1 - t) * p0[1] + 3 * (1 - t) * (1 - t) * p1[1] - 6 * t * (1 - t) * p1[1] - 3 * t * t * p2[1] + 6 * t * (1 - t) * p2[1] + 3 * t * t * p3[1]
  );
}
function curveCatmullRomCubicApproxPoints(points, tension = 0.5) {
  if (points.length < 2) {
    return;
  }
  const pointSets = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1 < 0 ? 0 : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1 >= points.length ? points.length - 1 : i + 1];
    const p3 = points[i + 2 >= points.length ? points.length - 1 : i + 2];
    const tangent1 = [(p2[0] - p0[0]) * tension, (p2[1] - p0[1]) * tension];
    const tangent2 = [(p3[0] - p1[0]) * tension, (p3[1] - p1[1]) * tension];
    const cp1x = p1[0] + tangent1[0] / 3;
    const cp1y = p1[1] + tangent1[1] / 3;
    const cp2x = p2[0] - tangent2[0] / 3;
    const cp2y = p2[1] - tangent2[1] / 3;
    pointSets.push(
      curve(
        pointFrom(p1[0], p1[1]),
        pointFrom(cp1x, cp1y),
        pointFrom(cp2x, cp2y),
        pointFrom(p2[0], p2[1])
      )
    );
  }
  return pointSets;
}
function curveOffsetPoints([p0, p1, p2, p3], offset, steps = 50) {
  const offsetPoints = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const c = curve(p0, p1, p2, p3);
    const point = bezierEquation(c, t);
    const tangent = vectorNormalize(curveTangent(c, t));
    const normal = vectorNormal(tangent);
    offsetPoints.push(pointFromVector(vectorScale(normal, offset), point));
  }
  return offsetPoints;
}
function curveLength(c) {
  const z2 = 0.5;
  let sum = 0;
  for (let i = 0; i < 24; i++) {
    const t = z2 * LegendreGaussN24TValues[i] + z2;
    const derivativeVector = curveTangent(c, t);
    const magnitude = Math.sqrt(
      derivativeVector[0] * derivativeVector[0] + derivativeVector[1] * derivativeVector[1]
    );
    sum += LegendreGaussN24CValues[i] * magnitude;
  }
  return z2 * sum;
}
function curveLengthAtParameter(c, t) {
  if (t <= 0) {
    return 0;
  }
  if (t >= 1) {
    return curveLength(c);
  }
  const z1 = t / 2;
  const z2 = t / 2;
  let sum = 0;
  for (let i = 0; i < 24; i++) {
    const parameter = z1 * LegendreGaussN24TValues[i] + z2;
    const derivativeVector = curveTangent(c, parameter);
    const magnitude = Math.sqrt(
      derivativeVector[0] * derivativeVector[0] + derivativeVector[1] * derivativeVector[1]
    );
    sum += LegendreGaussN24CValues[i] * magnitude;
  }
  return z1 * sum;
}
function curvePointAtLength(c, percent, totalLength = curveLength(c)) {
  if (percent <= 0) {
    return bezierEquation(c, 0);
  }
  if (percent >= 1) {
    return bezierEquation(c, 1);
  }
  const targetLength = totalLength * percent;
  let tMin = 0;
  let tMax = 1;
  let t = percent;
  let currentLength = 0;
  const tolerance = totalLength * 1e-4;
  const maxIterations = 20;
  for (let iteration = 0; iteration < maxIterations; iteration++) {
    currentLength = curveLengthAtParameter(c, t);
    const error = Math.abs(currentLength - targetLength);
    if (error < tolerance) {
      break;
    }
    if (currentLength < targetLength) {
      tMin = t;
    } else {
      tMax = t;
    }
    t = (tMin + tMax) / 2;
  }
  return bezierEquation(c, t);
}

// packages/math/src/ellipse.ts
init_define_import_meta_env();
function ellipse(center, halfWidth, halfHeight) {
  return {
    center,
    halfWidth,
    halfHeight
  };
}
var ellipseDistanceFromPoint = (p, ellipse3) => {
  const { halfWidth, halfHeight, center } = ellipse3;
  const a2 = halfWidth;
  const b2 = halfHeight;
  const translatedPoint = vectorAdd(
    vectorFromPoint(p),
    vectorScale(vectorFromPoint(center), -1)
  );
  if (a2 === b2) {
    return Math.abs(Math.hypot(translatedPoint[0], translatedPoint[1]) - a2);
  }
  const px = Math.abs(translatedPoint[0]);
  const py = Math.abs(translatedPoint[1]);
  let tx = 0.707;
  let ty = 0.707;
  for (let i = 0; i < 3; i++) {
    const x = a2 * tx;
    const y = b2 * ty;
    const ex = (a2 * a2 - b2 * b2) * tx ** 3 / a2;
    const ey = (b2 * b2 - a2 * a2) * ty ** 3 / b2;
    const rx = x - ex;
    const ry = y - ey;
    const qx = px - ex;
    const qy = py - ey;
    const r = Math.hypot(ry, rx);
    const q = Math.hypot(qy, qx);
    if (q === 0) {
      break;
    }
    tx = Math.min(1, Math.max(0, (qx * r / q + ex) / a2));
    ty = Math.min(1, Math.max(0, (qy * r / q + ey) / b2));
    const t = Math.hypot(ty, tx);
    tx /= t;
    ty /= t;
  }
  const [minX, minY] = [
    a2 * tx * (translatedPoint[0] < 0 ? -1 : 1),
    b2 * ty * (translatedPoint[1] < 0 ? -1 : 1)
  ];
  return pointDistance(pointFromVector(translatedPoint), pointFrom(minX, minY));
};
function ellipseSegmentInterceptPoints(e, s) {
  const rx = e.halfWidth;
  const ry = e.halfHeight;
  const dir = vectorFromPoint(s[1], s[0]);
  const diff = vector(s[0][0] - e.center[0], s[0][1] - e.center[1]);
  const mDir = vector(dir[0] / (rx * rx), dir[1] / (ry * ry));
  const mDiff = vector(diff[0] / (rx * rx), diff[1] / (ry * ry));
  const a2 = vectorDot(dir, mDir);
  const b2 = vectorDot(dir, mDiff);
  const c = vectorDot(diff, mDiff) - 1;
  const d = b2 * b2 - a2 * c;
  const intersections = [];
  if (d > 0) {
    const t_a = (-b2 - Math.sqrt(d)) / a2;
    const t_b = (-b2 + Math.sqrt(d)) / a2;
    if (0 <= t_a && t_a <= 1) {
      intersections.push(
        pointFrom(
          s[0][0] + (s[1][0] - s[0][0]) * t_a,
          s[0][1] + (s[1][1] - s[0][1]) * t_a
        )
      );
    }
    if (0 <= t_b && t_b <= 1) {
      intersections.push(
        pointFrom(
          s[0][0] + (s[1][0] - s[0][0]) * t_b,
          s[0][1] + (s[1][1] - s[0][1]) * t_b
        )
      );
    }
  } else if (d === 0) {
    const t = -b2 / a2;
    if (0 <= t && t <= 1) {
      intersections.push(
        pointFrom(
          s[0][0] + (s[1][0] - s[0][0]) * t,
          s[0][1] + (s[1][1] - s[0][1]) * t
        )
      );
    }
  }
  return intersections;
}

// packages/math/src/line.ts
init_define_import_meta_env();
function line(a2, b2) {
  return [a2, b2];
}
function linesIntersectAt(a2, b2) {
  const A1 = a2[1][1] - a2[0][1];
  const B1 = a2[0][0] - a2[1][0];
  const A2 = b2[1][1] - b2[0][1];
  const B2 = b2[0][0] - b2[1][0];
  const D = A1 * B2 - A2 * B1;
  if (D !== 0) {
    const C1 = A1 * a2[0][0] + B1 * a2[0][1];
    const C2 = A2 * b2[0][0] + B2 * b2[0][1];
    return pointFrom((C1 * B2 - C2 * B1) / D, (A1 * C2 - A2 * C1) / D);
  }
  return null;
}

// packages/math/src/pca.ts
init_define_import_meta_env();

// packages/math/src/polygon.ts
init_define_import_meta_env();
function polygonFromPoints(points) {
  return polygonClose(points);
}
var polygonIncludesPoint = (point, polygon3) => {
  const x = point[0];
  const y = point[1];
  let inside = false;
  for (let i = 0, j = polygon3.length - 1; i < polygon3.length; j = i++) {
    const xi = polygon3[i][0];
    const yi = polygon3[i][1];
    const xj = polygon3[j][0];
    const yj = polygon3[j][1];
    if ((yi > y && yj <= y || yi <= y && yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
};
var polygonIncludesPointNonZero = (point, polygon3) => {
  const [x, y] = point;
  let windingNumber = 0;
  for (let i = 0; i < polygon3.length; i++) {
    const j = (i + 1) % polygon3.length;
    const [xi, yi] = polygon3[i];
    const [xj, yj] = polygon3[j];
    if (yi <= y) {
      if (yj > y) {
        if ((xj - xi) * (y - yi) - (x - xi) * (yj - yi) > 0) {
          windingNumber++;
        }
      }
    } else if (yj <= y) {
      if ((xj - xi) * (y - yi) - (x - xi) * (yj - yi) < 0) {
        windingNumber--;
      }
    }
  }
  return windingNumber !== 0;
};
function polygonClose(polygon3) {
  return polygonIsClosed(polygon3) ? polygon3 : [...polygon3, polygon3[0]];
}
function polygonIsClosed(polygon3, tolerance = PRECISION) {
  return pointsEqual(polygon3[0], polygon3[polygon3.length - 1], tolerance);
}

// packages/math/src/range.ts
init_define_import_meta_env();

// packages/math/src/rectangle.ts
init_define_import_meta_env();

// packages/math/src/segment.ts
init_define_import_meta_env();
function lineSegment(a2, b2) {
  return [a2, b2];
}
var pointOnLineSegment = (point, line3, threshold = PRECISION) => {
  const distance3 = distanceToLineSegment(point, line3);
  if (distance3 === 0) {
    return true;
  }
  return distance3 < threshold;
};
var distanceToLineSegment = (point, line3) => {
  return pointDistance(
    point,
    lineSegmentPointAt(line3, lineSegmentClosestParameter(point, line3))
  );
};
function lineSegmentPointAt(line3, t) {
  const [[x1, y1], [x2, y2]] = line3;
  return pointFrom(x1 + t * (x2 - x1), y1 + t * (y2 - y1));
}
function lineSegmentIntersectionPoints(l2, s, threshold) {
  const candidate = linesIntersectAt(line(l2[0], l2[1]), line(s[0], s[1]));
  if (!candidate || !pointOnLineSegment(candidate, s, threshold) || !pointOnLineSegment(candidate, l2, threshold)) {
    return null;
  }
  return candidate;
}
function lineSegmentClosestParameter(point, line3) {
  const [x, y] = point;
  const [[x1, y1], [x2, y2]] = line3;
  const A2 = x - x1;
  const B2 = y - y1;
  const C2 = x2 - x1;
  const D = y2 - y1;
  const dot = A2 * C2 + B2 * D;
  const len_sq = C2 * C2 + D * D;
  let param = 0;
  if (len_sq !== 0) {
    param = dot / len_sq;
  }
  return Math.max(0, Math.min(1, param));
}

// packages/math/src/rectangle.ts
function rectangle(topLeft, bottomRight) {
  return [topLeft, bottomRight];
}

// packages/math/src/triangle.ts
init_define_import_meta_env();
function triangleIncludesPoint([a2, b2, c], p) {
  const triangleSign = (p1, p2, p3) => (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1]);
  const d1 = triangleSign(p, a2, b2);
  const d2 = triangleSign(p, b2, c);
  const d3 = triangleSign(p, c, a2);
  const has_neg = d1 < 0 || d2 < 0 || d3 < 0;
  const has_pos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(has_neg && has_pos);
}

// packages/math/src/types.ts
init_define_import_meta_env();

// packages/math/src/pointsOnCurve.ts
init_define_import_meta_env();
function distance(p1, p2) {
  return Math.sqrt(distanceSq(p1, p2));
}
function distanceSq(p1, p2) {
  return Math.pow(p1[0] - p2[0], 2) + Math.pow(p1[1] - p2[1], 2);
}
function distanceToSegmentSq(p, v, w) {
  const l2 = distanceSq(v, w);
  if (l2 === 0) {
    return distanceSq(p, v);
  }
  let t = ((p[0] - v[0]) * (w[0] - v[0]) + (p[1] - v[1]) * (w[1] - v[1])) / l2;
  t = Math.max(0, Math.min(1, t));
  return distanceSq(p, lerp(v, w, t));
}
function lerp(a2, b2, t) {
  return [a2[0] + (b2[0] - a2[0]) * t, a2[1] + (b2[1] - a2[1]) * t];
}
function flatness(points, offset) {
  const p1 = points[offset + 0];
  const p2 = points[offset + 1];
  const p3 = points[offset + 2];
  const p4 = points[offset + 3];
  let ux = 3 * p2[0] - 2 * p1[0] - p4[0];
  ux *= ux;
  let uy = 3 * p2[1] - 2 * p1[1] - p4[1];
  uy *= uy;
  let vx = 3 * p3[0] - 2 * p4[0] - p1[0];
  vx *= vx;
  let vy = 3 * p3[1] - 2 * p4[1] - p1[1];
  vy *= vy;
  if (ux < vx) {
    ux = vx;
  }
  if (uy < vy) {
    uy = vy;
  }
  return ux + uy;
}
function getPointsOnBezierCurveWithSplitting(points, offset, tolerance, newPoints) {
  const outPoints = newPoints || [];
  if (flatness(points, offset) < tolerance) {
    const p0 = points[offset + 0];
    if (outPoints.length) {
      const d = distance(outPoints[outPoints.length - 1], p0);
      if (d > 1) {
        outPoints.push(p0);
      }
    } else {
      outPoints.push(p0);
    }
    outPoints.push(points[offset + 3]);
  } else {
    const t = 0.5;
    const p1 = points[offset + 0];
    const p2 = points[offset + 1];
    const p3 = points[offset + 2];
    const p4 = points[offset + 3];
    const q1 = lerp(p1, p2, t);
    const q2 = lerp(p2, p3, t);
    const q3 = lerp(p3, p4, t);
    const r1 = lerp(q1, q2, t);
    const r2 = lerp(q2, q3, t);
    const red = lerp(r1, r2, t);
    getPointsOnBezierCurveWithSplitting(
      [p1, q1, r1, red],
      0,
      tolerance,
      outPoints
    );
    getPointsOnBezierCurveWithSplitting(
      [red, r2, q3, p4],
      0,
      tolerance,
      outPoints
    );
  }
  return outPoints;
}
function simplify(points, distance3) {
  return simplifyPoints(points, 0, points.length, distance3);
}
function simplifyPoints(points, start, end, epsilon, newPoints) {
  const outPoints = newPoints || [];
  const s = points[start];
  const e = points[end - 1];
  let maxDistSq = 0;
  let maxNdx = 1;
  for (let i = start + 1; i < end - 1; ++i) {
    const distSq = distanceToSegmentSq(points[i], s, e);
    if (distSq > maxDistSq) {
      maxDistSq = distSq;
      maxNdx = i;
    }
  }
  if (Math.sqrt(maxDistSq) > epsilon) {
    simplifyPoints(points, start, maxNdx + 1, epsilon, outPoints);
    simplifyPoints(points, maxNdx, end, epsilon, outPoints);
  } else {
    if (!outPoints.length) {
      outPoints.push(s);
    }
    outPoints.push(e);
  }
  return outPoints;
}
function pointsOnBezierCurves(points, tolerance = 0.15, distance3) {
  const newPoints = [];
  const numSegments = (points.length - 1) / 3;
  for (let i = 0; i < numSegments; i++) {
    const offset = i * 3;
    getPointsOnBezierCurveWithSplitting(points, offset, tolerance, newPoints);
  }
  if (distance3 && distance3 > 0) {
    return simplifyPoints(newPoints, 0, newPoints.length, distance3);
  }
  return newPoints;
}

// packages/math/src/curveToBezier.ts
init_define_import_meta_env();
function clone(p) {
  return [...p];
}
function curveToBezier(pointsIn, curveTightness = 0) {
  const len = pointsIn.length;
  if (len < 3) {
    throw new Error("A curve must have at least three points.");
  }
  const out = [];
  if (len === 3) {
    out.push(
      clone(pointsIn[0]),
      clone(pointsIn[1]),
      clone(pointsIn[2]),
      clone(pointsIn[2])
    );
  } else {
    const points = [];
    points.push(pointsIn[0], pointsIn[0]);
    for (let i = 1; i < pointsIn.length; i++) {
      points.push(pointsIn[i]);
      if (i === pointsIn.length - 1) {
        points.push(pointsIn[i]);
      }
    }
    const b2 = [];
    const s = 1 - curveTightness;
    out.push(clone(points[0]));
    for (let i = 1; i + 2 < points.length; i++) {
      const cachedVertArray = points[i];
      b2[0] = [cachedVertArray[0], cachedVertArray[1]];
      b2[1] = [
        cachedVertArray[0] + (s * points[i + 1][0] - s * points[i - 1][0]) / 6,
        cachedVertArray[1] + (s * points[i + 1][1] - s * points[i - 1][1]) / 6
      ];
      b2[2] = [
        points[i + 1][0] + (s * points[i][0] - s * points[i + 2][0]) / 6,
        points[i + 1][1] + (s * points[i][1] - s * points[i + 2][1]) / 6
      ];
      b2[3] = [points[i + 1][0], points[i + 1][1]];
      out.push(b2[1], b2[2], b2[3]);
    }
  }
  return out;
}

// packages/math/src/random.ts
init_define_import_meta_env();
function randomSeed() {
  return Math.floor(Math.random() * 2 ** 31);
}
var Random = class {
  seed;
  constructor(seed) {
    this.seed = seed;
  }
  next() {
    if (this.seed) {
      return (2 ** 31 - 1 & (this.seed = Math.imul(48271, this.seed))) / 2 ** 31;
    }
    return Math.random();
  }
};

// packages/common/src/bounds.ts
var getCenterForBounds = (bounds) => pointFrom(
  bounds[0] + (bounds[2] - bounds[0]) / 2,
  bounds[1] + (bounds[3] - bounds[1]) / 2
);

// packages/common/src/colors.ts
init_define_import_meta_env();

// node_modules/.pnpm/tinycolor2@1.6.0/node_modules/tinycolor2/esm/tinycolor.js
init_define_import_meta_env();
function _typeof(obj) {
  "@babel/helpers - typeof";
  return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(obj2) {
    return typeof obj2;
  } : function(obj2) {
    return obj2 && "function" == typeof Symbol && obj2.constructor === Symbol && obj2 !== Symbol.prototype ? "symbol" : typeof obj2;
  }, _typeof(obj);
}
var trimLeft = /^\s+/;
var trimRight = /\s+$/;
function tinycolor(color, opts) {
  color = color ? color : "";
  opts = opts || {};
  if (color instanceof tinycolor) {
    return color;
  }
  if (!(this instanceof tinycolor)) {
    return new tinycolor(color, opts);
  }
  var rgb = inputToRGB(color);
  this._originalInput = color, this._r = rgb.r, this._g = rgb.g, this._b = rgb.b, this._a = rgb.a, this._roundA = Math.round(100 * this._a) / 100, this._format = opts.format || rgb.format;
  this._gradientType = opts.gradientType;
  if (this._r < 1)
    this._r = Math.round(this._r);
  if (this._g < 1)
    this._g = Math.round(this._g);
  if (this._b < 1)
    this._b = Math.round(this._b);
  this._ok = rgb.ok;
}
tinycolor.prototype = {
  isDark: function isDark() {
    return this.getBrightness() < 128;
  },
  isLight: function isLight() {
    return !this.isDark();
  },
  isValid: function isValid() {
    return this._ok;
  },
  getOriginalInput: function getOriginalInput() {
    return this._originalInput;
  },
  getFormat: function getFormat() {
    return this._format;
  },
  getAlpha: function getAlpha() {
    return this._a;
  },
  getBrightness: function getBrightness() {
    var rgb = this.toRgb();
    return (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1e3;
  },
  getLuminance: function getLuminance() {
    var rgb = this.toRgb();
    var RsRGB, GsRGB, BsRGB, R2, G2, B2;
    RsRGB = rgb.r / 255;
    GsRGB = rgb.g / 255;
    BsRGB = rgb.b / 255;
    if (RsRGB <= 0.03928)
      R2 = RsRGB / 12.92;
    else
      R2 = Math.pow((RsRGB + 0.055) / 1.055, 2.4);
    if (GsRGB <= 0.03928)
      G2 = GsRGB / 12.92;
    else
      G2 = Math.pow((GsRGB + 0.055) / 1.055, 2.4);
    if (BsRGB <= 0.03928)
      B2 = BsRGB / 12.92;
    else
      B2 = Math.pow((BsRGB + 0.055) / 1.055, 2.4);
    return 0.2126 * R2 + 0.7152 * G2 + 0.0722 * B2;
  },
  setAlpha: function setAlpha(value) {
    this._a = boundAlpha(value);
    this._roundA = Math.round(100 * this._a) / 100;
    return this;
  },
  toHsv: function toHsv() {
    var hsv = rgbToHsv(this._r, this._g, this._b);
    return {
      h: hsv.h * 360,
      s: hsv.s,
      v: hsv.v,
      a: this._a
    };
  },
  toHsvString: function toHsvString() {
    var hsv = rgbToHsv(this._r, this._g, this._b);
    var h = Math.round(hsv.h * 360), s = Math.round(hsv.s * 100), v = Math.round(hsv.v * 100);
    return this._a == 1 ? "hsv(" + h + ", " + s + "%, " + v + "%)" : "hsva(" + h + ", " + s + "%, " + v + "%, " + this._roundA + ")";
  },
  toHsl: function toHsl() {
    var hsl = rgbToHsl(this._r, this._g, this._b);
    return {
      h: hsl.h * 360,
      s: hsl.s,
      l: hsl.l,
      a: this._a
    };
  },
  toHslString: function toHslString() {
    var hsl = rgbToHsl(this._r, this._g, this._b);
    var h = Math.round(hsl.h * 360), s = Math.round(hsl.s * 100), l2 = Math.round(hsl.l * 100);
    return this._a == 1 ? "hsl(" + h + ", " + s + "%, " + l2 + "%)" : "hsla(" + h + ", " + s + "%, " + l2 + "%, " + this._roundA + ")";
  },
  toHex: function toHex(allow3Char) {
    return rgbToHex(this._r, this._g, this._b, allow3Char);
  },
  toHexString: function toHexString(allow3Char) {
    return "#" + this.toHex(allow3Char);
  },
  toHex8: function toHex8(allow4Char) {
    return rgbaToHex(this._r, this._g, this._b, this._a, allow4Char);
  },
  toHex8String: function toHex8String(allow4Char) {
    return "#" + this.toHex8(allow4Char);
  },
  toRgb: function toRgb() {
    return {
      r: Math.round(this._r),
      g: Math.round(this._g),
      b: Math.round(this._b),
      a: this._a
    };
  },
  toRgbString: function toRgbString() {
    return this._a == 1 ? "rgb(" + Math.round(this._r) + ", " + Math.round(this._g) + ", " + Math.round(this._b) + ")" : "rgba(" + Math.round(this._r) + ", " + Math.round(this._g) + ", " + Math.round(this._b) + ", " + this._roundA + ")";
  },
  toPercentageRgb: function toPercentageRgb() {
    return {
      r: Math.round(bound01(this._r, 255) * 100) + "%",
      g: Math.round(bound01(this._g, 255) * 100) + "%",
      b: Math.round(bound01(this._b, 255) * 100) + "%",
      a: this._a
    };
  },
  toPercentageRgbString: function toPercentageRgbString() {
    return this._a == 1 ? "rgb(" + Math.round(bound01(this._r, 255) * 100) + "%, " + Math.round(bound01(this._g, 255) * 100) + "%, " + Math.round(bound01(this._b, 255) * 100) + "%)" : "rgba(" + Math.round(bound01(this._r, 255) * 100) + "%, " + Math.round(bound01(this._g, 255) * 100) + "%, " + Math.round(bound01(this._b, 255) * 100) + "%, " + this._roundA + ")";
  },
  toName: function toName() {
    if (this._a === 0) {
      return "transparent";
    }
    if (this._a < 1) {
      return false;
    }
    return hexNames[rgbToHex(this._r, this._g, this._b, true)] || false;
  },
  toFilter: function toFilter(secondColor) {
    var hex8String = "#" + rgbaToArgbHex(this._r, this._g, this._b, this._a);
    var secondHex8String = hex8String;
    var gradientType = this._gradientType ? "GradientType = 1, " : "";
    if (secondColor) {
      var s = tinycolor(secondColor);
      secondHex8String = "#" + rgbaToArgbHex(s._r, s._g, s._b, s._a);
    }
    return "progid:DXImageTransform.Microsoft.gradient(" + gradientType + "startColorstr=" + hex8String + ",endColorstr=" + secondHex8String + ")";
  },
  toString: function toString(format) {
    var formatSet = !!format;
    format = format || this._format;
    var formattedString = false;
    var hasAlpha = this._a < 1 && this._a >= 0;
    var needsAlphaFormat = !formatSet && hasAlpha && (format === "hex" || format === "hex6" || format === "hex3" || format === "hex4" || format === "hex8" || format === "name");
    if (needsAlphaFormat) {
      if (format === "name" && this._a === 0) {
        return this.toName();
      }
      return this.toRgbString();
    }
    if (format === "rgb") {
      formattedString = this.toRgbString();
    }
    if (format === "prgb") {
      formattedString = this.toPercentageRgbString();
    }
    if (format === "hex" || format === "hex6") {
      formattedString = this.toHexString();
    }
    if (format === "hex3") {
      formattedString = this.toHexString(true);
    }
    if (format === "hex4") {
      formattedString = this.toHex8String(true);
    }
    if (format === "hex8") {
      formattedString = this.toHex8String();
    }
    if (format === "name") {
      formattedString = this.toName();
    }
    if (format === "hsl") {
      formattedString = this.toHslString();
    }
    if (format === "hsv") {
      formattedString = this.toHsvString();
    }
    return formattedString || this.toHexString();
  },
  clone: function clone2() {
    return tinycolor(this.toString());
  },
  _applyModification: function _applyModification(fn, args) {
    var color = fn.apply(null, [this].concat([].slice.call(args)));
    this._r = color._r;
    this._g = color._g;
    this._b = color._b;
    this.setAlpha(color._a);
    return this;
  },
  lighten: function lighten() {
    return this._applyModification(_lighten, arguments);
  },
  brighten: function brighten() {
    return this._applyModification(_brighten, arguments);
  },
  darken: function darken() {
    return this._applyModification(_darken, arguments);
  },
  desaturate: function desaturate() {
    return this._applyModification(_desaturate, arguments);
  },
  saturate: function saturate() {
    return this._applyModification(_saturate, arguments);
  },
  greyscale: function greyscale() {
    return this._applyModification(_greyscale, arguments);
  },
  spin: function spin() {
    return this._applyModification(_spin, arguments);
  },
  _applyCombination: function _applyCombination(fn, args) {
    return fn.apply(null, [this].concat([].slice.call(args)));
  },
  analogous: function analogous() {
    return this._applyCombination(_analogous, arguments);
  },
  complement: function complement() {
    return this._applyCombination(_complement, arguments);
  },
  monochromatic: function monochromatic() {
    return this._applyCombination(_monochromatic, arguments);
  },
  splitcomplement: function splitcomplement() {
    return this._applyCombination(_splitcomplement, arguments);
  },
  // Disabled until https://github.com/bgrins/TinyColor/issues/254
  // polyad: function (number) {
  //   return this._applyCombination(polyad, [number]);
  // },
  triad: function triad() {
    return this._applyCombination(polyad, [3]);
  },
  tetrad: function tetrad() {
    return this._applyCombination(polyad, [4]);
  }
};
tinycolor.fromRatio = function(color, opts) {
  if (_typeof(color) == "object") {
    var newColor = {};
    for (var i in color) {
      if (color.hasOwnProperty(i)) {
        if (i === "a") {
          newColor[i] = color[i];
        } else {
          newColor[i] = convertToPercentage(color[i]);
        }
      }
    }
    color = newColor;
  }
  return tinycolor(color, opts);
};
function inputToRGB(color) {
  var rgb = {
    r: 0,
    g: 0,
    b: 0
  };
  var a2 = 1;
  var s = null;
  var v = null;
  var l2 = null;
  var ok = false;
  var format = false;
  if (typeof color == "string") {
    color = stringInputToObject(color);
  }
  if (_typeof(color) == "object") {
    if (isValidCSSUnit(color.r) && isValidCSSUnit(color.g) && isValidCSSUnit(color.b)) {
      rgb = rgbToRgb(color.r, color.g, color.b);
      ok = true;
      format = String(color.r).substr(-1) === "%" ? "prgb" : "rgb";
    } else if (isValidCSSUnit(color.h) && isValidCSSUnit(color.s) && isValidCSSUnit(color.v)) {
      s = convertToPercentage(color.s);
      v = convertToPercentage(color.v);
      rgb = hsvToRgb(color.h, s, v);
      ok = true;
      format = "hsv";
    } else if (isValidCSSUnit(color.h) && isValidCSSUnit(color.s) && isValidCSSUnit(color.l)) {
      s = convertToPercentage(color.s);
      l2 = convertToPercentage(color.l);
      rgb = hslToRgb(color.h, s, l2);
      ok = true;
      format = "hsl";
    }
    if (color.hasOwnProperty("a")) {
      a2 = color.a;
    }
  }
  a2 = boundAlpha(a2);
  return {
    ok,
    format: color.format || format,
    r: Math.min(255, Math.max(rgb.r, 0)),
    g: Math.min(255, Math.max(rgb.g, 0)),
    b: Math.min(255, Math.max(rgb.b, 0)),
    a: a2
  };
}
function rgbToRgb(r, g, b2) {
  return {
    r: bound01(r, 255) * 255,
    g: bound01(g, 255) * 255,
    b: bound01(b2, 255) * 255
  };
}
function rgbToHsl(r, g, b2) {
  r = bound01(r, 255);
  g = bound01(g, 255);
  b2 = bound01(b2, 255);
  var max = Math.max(r, g, b2), min = Math.min(r, g, b2);
  var h, s, l2 = (max + min) / 2;
  if (max == min) {
    h = s = 0;
  } else {
    var d = max - min;
    s = l2 > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b2) / d + (g < b2 ? 6 : 0);
        break;
      case g:
        h = (b2 - r) / d + 2;
        break;
      case b2:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return {
    h,
    s,
    l: l2
  };
}
function hslToRgb(h, s, l2) {
  var r, g, b2;
  h = bound01(h, 360);
  s = bound01(s, 100);
  l2 = bound01(l2, 100);
  function hue2rgb(p2, q2, t) {
    if (t < 0)
      t += 1;
    if (t > 1)
      t -= 1;
    if (t < 1 / 6)
      return p2 + (q2 - p2) * 6 * t;
    if (t < 1 / 2)
      return q2;
    if (t < 2 / 3)
      return p2 + (q2 - p2) * (2 / 3 - t) * 6;
    return p2;
  }
  if (s === 0) {
    r = g = b2 = l2;
  } else {
    var q = l2 < 0.5 ? l2 * (1 + s) : l2 + s - l2 * s;
    var p = 2 * l2 - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b2 = hue2rgb(p, q, h - 1 / 3);
  }
  return {
    r: r * 255,
    g: g * 255,
    b: b2 * 255
  };
}
function rgbToHsv(r, g, b2) {
  r = bound01(r, 255);
  g = bound01(g, 255);
  b2 = bound01(b2, 255);
  var max = Math.max(r, g, b2), min = Math.min(r, g, b2);
  var h, s, v = max;
  var d = max - min;
  s = max === 0 ? 0 : d / max;
  if (max == min) {
    h = 0;
  } else {
    switch (max) {
      case r:
        h = (g - b2) / d + (g < b2 ? 6 : 0);
        break;
      case g:
        h = (b2 - r) / d + 2;
        break;
      case b2:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return {
    h,
    s,
    v
  };
}
function hsvToRgb(h, s, v) {
  h = bound01(h, 360) * 6;
  s = bound01(s, 100);
  v = bound01(v, 100);
  var i = Math.floor(h), f = h - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s), mod = i % 6, r = [v, q, p, p, t, v][mod], g = [t, v, v, q, p, p][mod], b2 = [p, p, t, v, v, q][mod];
  return {
    r: r * 255,
    g: g * 255,
    b: b2 * 255
  };
}
function rgbToHex(r, g, b2, allow3Char) {
  var hex = [pad2(Math.round(r).toString(16)), pad2(Math.round(g).toString(16)), pad2(Math.round(b2).toString(16))];
  if (allow3Char && hex[0].charAt(0) == hex[0].charAt(1) && hex[1].charAt(0) == hex[1].charAt(1) && hex[2].charAt(0) == hex[2].charAt(1)) {
    return hex[0].charAt(0) + hex[1].charAt(0) + hex[2].charAt(0);
  }
  return hex.join("");
}
function rgbaToHex(r, g, b2, a2, allow4Char) {
  var hex = [pad2(Math.round(r).toString(16)), pad2(Math.round(g).toString(16)), pad2(Math.round(b2).toString(16)), pad2(convertDecimalToHex(a2))];
  if (allow4Char && hex[0].charAt(0) == hex[0].charAt(1) && hex[1].charAt(0) == hex[1].charAt(1) && hex[2].charAt(0) == hex[2].charAt(1) && hex[3].charAt(0) == hex[3].charAt(1)) {
    return hex[0].charAt(0) + hex[1].charAt(0) + hex[2].charAt(0) + hex[3].charAt(0);
  }
  return hex.join("");
}
function rgbaToArgbHex(r, g, b2, a2) {
  var hex = [pad2(convertDecimalToHex(a2)), pad2(Math.round(r).toString(16)), pad2(Math.round(g).toString(16)), pad2(Math.round(b2).toString(16))];
  return hex.join("");
}
tinycolor.equals = function(color1, color2) {
  if (!color1 || !color2)
    return false;
  return tinycolor(color1).toRgbString() == tinycolor(color2).toRgbString();
};
tinycolor.random = function() {
  return tinycolor.fromRatio({
    r: Math.random(),
    g: Math.random(),
    b: Math.random()
  });
};
function _desaturate(color, amount) {
  amount = amount === 0 ? 0 : amount || 10;
  var hsl = tinycolor(color).toHsl();
  hsl.s -= amount / 100;
  hsl.s = clamp01(hsl.s);
  return tinycolor(hsl);
}
function _saturate(color, amount) {
  amount = amount === 0 ? 0 : amount || 10;
  var hsl = tinycolor(color).toHsl();
  hsl.s += amount / 100;
  hsl.s = clamp01(hsl.s);
  return tinycolor(hsl);
}
function _greyscale(color) {
  return tinycolor(color).desaturate(100);
}
function _lighten(color, amount) {
  amount = amount === 0 ? 0 : amount || 10;
  var hsl = tinycolor(color).toHsl();
  hsl.l += amount / 100;
  hsl.l = clamp01(hsl.l);
  return tinycolor(hsl);
}
function _brighten(color, amount) {
  amount = amount === 0 ? 0 : amount || 10;
  var rgb = tinycolor(color).toRgb();
  rgb.r = Math.max(0, Math.min(255, rgb.r - Math.round(255 * -(amount / 100))));
  rgb.g = Math.max(0, Math.min(255, rgb.g - Math.round(255 * -(amount / 100))));
  rgb.b = Math.max(0, Math.min(255, rgb.b - Math.round(255 * -(amount / 100))));
  return tinycolor(rgb);
}
function _darken(color, amount) {
  amount = amount === 0 ? 0 : amount || 10;
  var hsl = tinycolor(color).toHsl();
  hsl.l -= amount / 100;
  hsl.l = clamp01(hsl.l);
  return tinycolor(hsl);
}
function _spin(color, amount) {
  var hsl = tinycolor(color).toHsl();
  var hue = (hsl.h + amount) % 360;
  hsl.h = hue < 0 ? 360 + hue : hue;
  return tinycolor(hsl);
}
function _complement(color) {
  var hsl = tinycolor(color).toHsl();
  hsl.h = (hsl.h + 180) % 360;
  return tinycolor(hsl);
}
function polyad(color, number) {
  if (isNaN(number) || number <= 0) {
    throw new Error("Argument to polyad must be a positive number");
  }
  var hsl = tinycolor(color).toHsl();
  var result = [tinycolor(color)];
  var step = 360 / number;
  for (var i = 1; i < number; i++) {
    result.push(tinycolor({
      h: (hsl.h + i * step) % 360,
      s: hsl.s,
      l: hsl.l
    }));
  }
  return result;
}
function _splitcomplement(color) {
  var hsl = tinycolor(color).toHsl();
  var h = hsl.h;
  return [tinycolor(color), tinycolor({
    h: (h + 72) % 360,
    s: hsl.s,
    l: hsl.l
  }), tinycolor({
    h: (h + 216) % 360,
    s: hsl.s,
    l: hsl.l
  })];
}
function _analogous(color, results, slices) {
  results = results || 6;
  slices = slices || 30;
  var hsl = tinycolor(color).toHsl();
  var part = 360 / slices;
  var ret = [tinycolor(color)];
  for (hsl.h = (hsl.h - (part * results >> 1) + 720) % 360; --results; ) {
    hsl.h = (hsl.h + part) % 360;
    ret.push(tinycolor(hsl));
  }
  return ret;
}
function _monochromatic(color, results) {
  results = results || 6;
  var hsv = tinycolor(color).toHsv();
  var h = hsv.h, s = hsv.s, v = hsv.v;
  var ret = [];
  var modification = 1 / results;
  while (results--) {
    ret.push(tinycolor({
      h,
      s,
      v
    }));
    v = (v + modification) % 1;
  }
  return ret;
}
tinycolor.mix = function(color1, color2, amount) {
  amount = amount === 0 ? 0 : amount || 50;
  var rgb1 = tinycolor(color1).toRgb();
  var rgb2 = tinycolor(color2).toRgb();
  var p = amount / 100;
  var rgba = {
    r: (rgb2.r - rgb1.r) * p + rgb1.r,
    g: (rgb2.g - rgb1.g) * p + rgb1.g,
    b: (rgb2.b - rgb1.b) * p + rgb1.b,
    a: (rgb2.a - rgb1.a) * p + rgb1.a
  };
  return tinycolor(rgba);
};
tinycolor.readability = function(color1, color2) {
  var c1 = tinycolor(color1);
  var c2 = tinycolor(color2);
  return (Math.max(c1.getLuminance(), c2.getLuminance()) + 0.05) / (Math.min(c1.getLuminance(), c2.getLuminance()) + 0.05);
};
tinycolor.isReadable = function(color1, color2, wcag2) {
  var readability = tinycolor.readability(color1, color2);
  var wcag2Parms, out;
  out = false;
  wcag2Parms = validateWCAG2Parms(wcag2);
  switch (wcag2Parms.level + wcag2Parms.size) {
    case "AAsmall":
    case "AAAlarge":
      out = readability >= 4.5;
      break;
    case "AAlarge":
      out = readability >= 3;
      break;
    case "AAAsmall":
      out = readability >= 7;
      break;
  }
  return out;
};
tinycolor.mostReadable = function(baseColor, colorList, args) {
  var bestColor = null;
  var bestScore = 0;
  var readability;
  var includeFallbackColors, level, size;
  args = args || {};
  includeFallbackColors = args.includeFallbackColors;
  level = args.level;
  size = args.size;
  for (var i = 0; i < colorList.length; i++) {
    readability = tinycolor.readability(baseColor, colorList[i]);
    if (readability > bestScore) {
      bestScore = readability;
      bestColor = tinycolor(colorList[i]);
    }
  }
  if (tinycolor.isReadable(baseColor, bestColor, {
    level,
    size
  }) || !includeFallbackColors) {
    return bestColor;
  } else {
    args.includeFallbackColors = false;
    return tinycolor.mostReadable(baseColor, ["#fff", "#000"], args);
  }
};
var names = tinycolor.names = {
  aliceblue: "f0f8ff",
  antiquewhite: "faebd7",
  aqua: "0ff",
  aquamarine: "7fffd4",
  azure: "f0ffff",
  beige: "f5f5dc",
  bisque: "ffe4c4",
  black: "000",
  blanchedalmond: "ffebcd",
  blue: "00f",
  blueviolet: "8a2be2",
  brown: "a52a2a",
  burlywood: "deb887",
  burntsienna: "ea7e5d",
  cadetblue: "5f9ea0",
  chartreuse: "7fff00",
  chocolate: "d2691e",
  coral: "ff7f50",
  cornflowerblue: "6495ed",
  cornsilk: "fff8dc",
  crimson: "dc143c",
  cyan: "0ff",
  darkblue: "00008b",
  darkcyan: "008b8b",
  darkgoldenrod: "b8860b",
  darkgray: "a9a9a9",
  darkgreen: "006400",
  darkgrey: "a9a9a9",
  darkkhaki: "bdb76b",
  darkmagenta: "8b008b",
  darkolivegreen: "556b2f",
  darkorange: "ff8c00",
  darkorchid: "9932cc",
  darkred: "8b0000",
  darksalmon: "e9967a",
  darkseagreen: "8fbc8f",
  darkslateblue: "483d8b",
  darkslategray: "2f4f4f",
  darkslategrey: "2f4f4f",
  darkturquoise: "00ced1",
  darkviolet: "9400d3",
  deeppink: "ff1493",
  deepskyblue: "00bfff",
  dimgray: "696969",
  dimgrey: "696969",
  dodgerblue: "1e90ff",
  firebrick: "b22222",
  floralwhite: "fffaf0",
  forestgreen: "228b22",
  fuchsia: "f0f",
  gainsboro: "dcdcdc",
  ghostwhite: "f8f8ff",
  gold: "ffd700",
  goldenrod: "daa520",
  gray: "808080",
  green: "008000",
  greenyellow: "adff2f",
  grey: "808080",
  honeydew: "f0fff0",
  hotpink: "ff69b4",
  indianred: "cd5c5c",
  indigo: "4b0082",
  ivory: "fffff0",
  khaki: "f0e68c",
  lavender: "e6e6fa",
  lavenderblush: "fff0f5",
  lawngreen: "7cfc00",
  lemonchiffon: "fffacd",
  lightblue: "add8e6",
  lightcoral: "f08080",
  lightcyan: "e0ffff",
  lightgoldenrodyellow: "fafad2",
  lightgray: "d3d3d3",
  lightgreen: "90ee90",
  lightgrey: "d3d3d3",
  lightpink: "ffb6c1",
  lightsalmon: "ffa07a",
  lightseagreen: "20b2aa",
  lightskyblue: "87cefa",
  lightslategray: "789",
  lightslategrey: "789",
  lightsteelblue: "b0c4de",
  lightyellow: "ffffe0",
  lime: "0f0",
  limegreen: "32cd32",
  linen: "faf0e6",
  magenta: "f0f",
  maroon: "800000",
  mediumaquamarine: "66cdaa",
  mediumblue: "0000cd",
  mediumorchid: "ba55d3",
  mediumpurple: "9370db",
  mediumseagreen: "3cb371",
  mediumslateblue: "7b68ee",
  mediumspringgreen: "00fa9a",
  mediumturquoise: "48d1cc",
  mediumvioletred: "c71585",
  midnightblue: "191970",
  mintcream: "f5fffa",
  mistyrose: "ffe4e1",
  moccasin: "ffe4b5",
  navajowhite: "ffdead",
  navy: "000080",
  oldlace: "fdf5e6",
  olive: "808000",
  olivedrab: "6b8e23",
  orange: "ffa500",
  orangered: "ff4500",
  orchid: "da70d6",
  palegoldenrod: "eee8aa",
  palegreen: "98fb98",
  paleturquoise: "afeeee",
  palevioletred: "db7093",
  papayawhip: "ffefd5",
  peachpuff: "ffdab9",
  peru: "cd853f",
  pink: "ffc0cb",
  plum: "dda0dd",
  powderblue: "b0e0e6",
  purple: "800080",
  rebeccapurple: "663399",
  red: "f00",
  rosybrown: "bc8f8f",
  royalblue: "4169e1",
  saddlebrown: "8b4513",
  salmon: "fa8072",
  sandybrown: "f4a460",
  seagreen: "2e8b57",
  seashell: "fff5ee",
  sienna: "a0522d",
  silver: "c0c0c0",
  skyblue: "87ceeb",
  slateblue: "6a5acd",
  slategray: "708090",
  slategrey: "708090",
  snow: "fffafa",
  springgreen: "00ff7f",
  steelblue: "4682b4",
  tan: "d2b48c",
  teal: "008080",
  thistle: "d8bfd8",
  tomato: "ff6347",
  turquoise: "40e0d0",
  violet: "ee82ee",
  wheat: "f5deb3",
  white: "fff",
  whitesmoke: "f5f5f5",
  yellow: "ff0",
  yellowgreen: "9acd32"
};
var hexNames = tinycolor.hexNames = flip(names);
function flip(o) {
  var flipped = {};
  for (var i in o) {
    if (o.hasOwnProperty(i)) {
      flipped[o[i]] = i;
    }
  }
  return flipped;
}
function boundAlpha(a2) {
  a2 = parseFloat(a2);
  if (isNaN(a2) || a2 < 0 || a2 > 1) {
    a2 = 1;
  }
  return a2;
}
function bound01(n, max) {
  if (isOnePointZero(n))
    n = "100%";
  var processPercent = isPercentage(n);
  n = Math.min(max, Math.max(0, parseFloat(n)));
  if (processPercent) {
    n = parseInt(n * max, 10) / 100;
  }
  if (Math.abs(n - max) < 1e-6) {
    return 1;
  }
  return n % max / parseFloat(max);
}
function clamp01(val) {
  return Math.min(1, Math.max(0, val));
}
function parseIntFromHex(val) {
  return parseInt(val, 16);
}
function isOnePointZero(n) {
  return typeof n == "string" && n.indexOf(".") != -1 && parseFloat(n) === 1;
}
function isPercentage(n) {
  return typeof n === "string" && n.indexOf("%") != -1;
}
function pad2(c) {
  return c.length == 1 ? "0" + c : "" + c;
}
function convertToPercentage(n) {
  if (n <= 1) {
    n = n * 100 + "%";
  }
  return n;
}
function convertDecimalToHex(d) {
  return Math.round(parseFloat(d) * 255).toString(16);
}
function convertHexToDecimal(h) {
  return parseIntFromHex(h) / 255;
}
var matchers = function() {
  var CSS_INTEGER = "[-\\+]?\\d+%?";
  var CSS_NUMBER = "[-\\+]?\\d*\\.\\d+%?";
  var CSS_UNIT = "(?:" + CSS_NUMBER + ")|(?:" + CSS_INTEGER + ")";
  var PERMISSIVE_MATCH3 = "[\\s|\\(]+(" + CSS_UNIT + ")[,|\\s]+(" + CSS_UNIT + ")[,|\\s]+(" + CSS_UNIT + ")\\s*\\)?";
  var PERMISSIVE_MATCH4 = "[\\s|\\(]+(" + CSS_UNIT + ")[,|\\s]+(" + CSS_UNIT + ")[,|\\s]+(" + CSS_UNIT + ")[,|\\s]+(" + CSS_UNIT + ")\\s*\\)?";
  return {
    CSS_UNIT: new RegExp(CSS_UNIT),
    rgb: new RegExp("rgb" + PERMISSIVE_MATCH3),
    rgba: new RegExp("rgba" + PERMISSIVE_MATCH4),
    hsl: new RegExp("hsl" + PERMISSIVE_MATCH3),
    hsla: new RegExp("hsla" + PERMISSIVE_MATCH4),
    hsv: new RegExp("hsv" + PERMISSIVE_MATCH3),
    hsva: new RegExp("hsva" + PERMISSIVE_MATCH4),
    hex3: /^#?([0-9a-fA-F]{1})([0-9a-fA-F]{1})([0-9a-fA-F]{1})$/,
    hex6: /^#?([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/,
    hex4: /^#?([0-9a-fA-F]{1})([0-9a-fA-F]{1})([0-9a-fA-F]{1})([0-9a-fA-F]{1})$/,
    hex8: /^#?([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/
  };
}();
function isValidCSSUnit(color) {
  return !!matchers.CSS_UNIT.exec(color);
}
function stringInputToObject(color) {
  color = color.replace(trimLeft, "").replace(trimRight, "").toLowerCase();
  var named = false;
  if (names[color]) {
    color = names[color];
    named = true;
  } else if (color == "transparent") {
    return {
      r: 0,
      g: 0,
      b: 0,
      a: 0,
      format: "name"
    };
  }
  var match;
  if (match = matchers.rgb.exec(color)) {
    return {
      r: match[1],
      g: match[2],
      b: match[3]
    };
  }
  if (match = matchers.rgba.exec(color)) {
    return {
      r: match[1],
      g: match[2],
      b: match[3],
      a: match[4]
    };
  }
  if (match = matchers.hsl.exec(color)) {
    return {
      h: match[1],
      s: match[2],
      l: match[3]
    };
  }
  if (match = matchers.hsla.exec(color)) {
    return {
      h: match[1],
      s: match[2],
      l: match[3],
      a: match[4]
    };
  }
  if (match = matchers.hsv.exec(color)) {
    return {
      h: match[1],
      s: match[2],
      v: match[3]
    };
  }
  if (match = matchers.hsva.exec(color)) {
    return {
      h: match[1],
      s: match[2],
      v: match[3],
      a: match[4]
    };
  }
  if (match = matchers.hex8.exec(color)) {
    return {
      r: parseIntFromHex(match[1]),
      g: parseIntFromHex(match[2]),
      b: parseIntFromHex(match[3]),
      a: convertHexToDecimal(match[4]),
      format: named ? "name" : "hex8"
    };
  }
  if (match = matchers.hex6.exec(color)) {
    return {
      r: parseIntFromHex(match[1]),
      g: parseIntFromHex(match[2]),
      b: parseIntFromHex(match[3]),
      format: named ? "name" : "hex"
    };
  }
  if (match = matchers.hex4.exec(color)) {
    return {
      r: parseIntFromHex(match[1] + "" + match[1]),
      g: parseIntFromHex(match[2] + "" + match[2]),
      b: parseIntFromHex(match[3] + "" + match[3]),
      a: convertHexToDecimal(match[4] + "" + match[4]),
      format: named ? "name" : "hex8"
    };
  }
  if (match = matchers.hex3.exec(color)) {
    return {
      r: parseIntFromHex(match[1] + "" + match[1]),
      g: parseIntFromHex(match[2] + "" + match[2]),
      b: parseIntFromHex(match[3] + "" + match[3]),
      format: named ? "name" : "hex"
    };
  }
  return false;
}
function validateWCAG2Parms(parms) {
  var level, size;
  parms = parms || {
    level: "AA",
    size: "small"
  };
  level = (parms.level || "AA").toUpperCase();
  size = (parms.size || "small").toLowerCase();
  if (level !== "AA" && level !== "AAA") {
    level = "AA";
  }
  if (size !== "small" && size !== "large") {
    size = "small";
  }
  return {
    level,
    size
  };
}

// packages/common/src/colors.ts
var DARK_MODE_COLORS_CACHE = typeof window !== "undefined" ? /* @__PURE__ */ new Map() : null;
var DARK_MODE_FILTER_INVERT_PERCENT = 93;
var DARK_MODE_FILTER_HUE_ROTATE_DEGREES = 180;
function cssHueRotate(red, green, blue, degrees) {
  const r = red / 255;
  const g = green / 255;
  const b2 = blue / 255;
  const a2 = degreesToRadians(degrees);
  const c = Math.cos(a2);
  const s = Math.sin(a2);
  const matrix = [
    0.213 + c * 0.787 - s * 0.213,
    0.715 - c * 0.715 - s * 0.715,
    0.072 - c * 0.072 + s * 0.928,
    0.213 - c * 0.213 + s * 0.143,
    0.715 + c * 0.285 + s * 0.14,
    0.072 - c * 0.072 - s * 0.283,
    0.213 - c * 0.213 - s * 0.787,
    0.715 - c * 0.715 + s * 0.715,
    0.072 + c * 0.928 + s * 0.072
  ];
  const newR = r * matrix[0] + g * matrix[1] + b2 * matrix[2];
  const newG = r * matrix[3] + g * matrix[4] + b2 * matrix[5];
  const newB = r * matrix[6] + g * matrix[7] + b2 * matrix[8];
  return {
    r: Math.round(Math.max(0, Math.min(1, newR)) * 255),
    g: Math.round(Math.max(0, Math.min(1, newG)) * 255),
    b: Math.round(Math.max(0, Math.min(1, newB)) * 255)
  };
}
var cssInvert = (r, g, b2, percent) => {
  const p = clamp(percent, 0, 100) / 100;
  const invertComponent = (color) => {
    const inverted = color * (1 - p) + (255 - color) * p;
    return Math.round(clamp(inverted, 0, 255));
  };
  const invertedR = invertComponent(r);
  const invertedG = invertComponent(g);
  const invertedB = invertComponent(b2);
  return { r: invertedR, g: invertedG, b: invertedB };
};
var applyDarkModeFilter = (color, enable = true) => {
  if (!enable) {
    return color;
  }
  const cached = DARK_MODE_COLORS_CACHE?.get(color);
  if (cached) {
    return cached;
  }
  const tc = tinycolor(color);
  const alpha = tc.getAlpha();
  const rgb = tc.toRgb();
  const inverted = cssInvert(
    rgb.r,
    rgb.g,
    rgb.b,
    DARK_MODE_FILTER_INVERT_PERCENT
  );
  const rotated = cssHueRotate(
    inverted.r,
    inverted.g,
    inverted.b,
    DARK_MODE_FILTER_HUE_ROTATE_DEGREES
  );
  const result = rgbToHex2(rotated.r, rotated.g, rotated.b, alpha);
  if (DARK_MODE_COLORS_CACHE) {
    DARK_MODE_COLORS_CACHE.set(color, result);
  }
  return result;
};
var pick = (source, keys) => {
  return keys.reduce((acc, key) => {
    if (key in source) {
      acc[key] = source[key];
    }
    return acc;
  }, {});
};
var DEFAULT_ELEMENT_STROKE_COLOR_INDEX = 4;
var DEFAULT_ELEMENT_BACKGROUND_COLOR_INDEX = 1;
var COLOR_PALETTE = {
  transparent: "transparent",
  black: "#1e1e1e",
  white: "#ffffff",
  // open-color from https://github.com/yeun/open-color/blob/master/open-color.js
  // corresponds to indexes [0,2,4,6,8] (weights: 50, 200, 400, 600, 800)
  gray: ["#f8f9fa", "#e9ecef", "#ced4da", "#868e96", "#343a40"],
  red: ["#fff5f5", "#ffc9c9", "#ff8787", "#fa5252", "#e03131"],
  pink: ["#fff0f6", "#fcc2d7", "#f783ac", "#e64980", "#c2255c"],
  grape: ["#f8f0fc", "#eebefa", "#da77f2", "#be4bdb", "#9c36b5"],
  violet: ["#f3f0ff", "#d0bfff", "#9775fa", "#7950f2", "#6741d9"],
  blue: ["#e7f5ff", "#a5d8ff", "#4dabf7", "#228be6", "#1971c2"],
  cyan: ["#e3fafc", "#99e9f2", "#3bc9db", "#15aabf", "#0c8599"],
  teal: ["#e6fcf5", "#96f2d7", "#38d9a9", "#12b886", "#099268"],
  green: ["#ebfbee", "#b2f2bb", "#69db7c", "#40c057", "#2f9e44"],
  yellow: ["#fff9db", "#ffec99", "#ffd43b", "#fab005", "#f08c00"],
  orange: ["#fff4e6", "#ffd8a8", "#ffa94d", "#fd7e14", "#e8590c"],
  // radix bronze shades [3,5,7,9,11]
  bronze: ["#f8f1ee", "#eaddd7", "#d2bab0", "#a18072", "#846358"]
};
var COMMON_ELEMENT_SHADES = pick(COLOR_PALETTE, [
  "cyan",
  "blue",
  "violet",
  "grape",
  "pink",
  "green",
  "teal",
  "yellow",
  "orange",
  "red"
]);
var DEFAULT_ELEMENT_STROKE_PICKS = [
  COLOR_PALETTE.black,
  COLOR_PALETTE.red[DEFAULT_ELEMENT_STROKE_COLOR_INDEX],
  COLOR_PALETTE.green[DEFAULT_ELEMENT_STROKE_COLOR_INDEX],
  COLOR_PALETTE.blue[DEFAULT_ELEMENT_STROKE_COLOR_INDEX],
  COLOR_PALETTE.yellow[DEFAULT_ELEMENT_STROKE_COLOR_INDEX]
];
var DEFAULT_ELEMENT_BACKGROUND_PICKS = [
  COLOR_PALETTE.transparent,
  COLOR_PALETTE.red[DEFAULT_ELEMENT_BACKGROUND_COLOR_INDEX],
  COLOR_PALETTE.green[DEFAULT_ELEMENT_BACKGROUND_COLOR_INDEX],
  COLOR_PALETTE.blue[DEFAULT_ELEMENT_BACKGROUND_COLOR_INDEX],
  COLOR_PALETTE.yellow[DEFAULT_ELEMENT_BACKGROUND_COLOR_INDEX]
];
var BUCKET_FILL_BACKGROUND_PICKS = [
  COLOR_PALETTE.white,
  COLOR_PALETTE.red[DEFAULT_ELEMENT_BACKGROUND_COLOR_INDEX],
  COLOR_PALETTE.green[DEFAULT_ELEMENT_BACKGROUND_COLOR_INDEX],
  COLOR_PALETTE.blue[DEFAULT_ELEMENT_BACKGROUND_COLOR_INDEX],
  COLOR_PALETTE.yellow[DEFAULT_ELEMENT_BACKGROUND_COLOR_INDEX]
];
var DEFAULT_STICKY_NOTE_BG = "#ffdf6b";
var STICKY_NOTE_BACKGROUND_PICKS = [
  DEFAULT_STICKY_NOTE_BG,
  COLOR_PALETTE.pink[1],
  COLOR_PALETTE.green[1],
  COLOR_PALETTE.blue[1],
  COLOR_PALETTE.orange[1]
];
var DEFAULT_CANVAS_BACKGROUND_PICKS = [
  COLOR_PALETTE.white,
  // radix slate2
  "#f8f9fa",
  // radix blue2
  "#f5faff",
  // radix yellow2
  "#fffce8",
  // radix bronze2
  "#fdf8f6"
];
var DEFAULT_ELEMENT_STROKE_COLOR_PALETTE = {
  // 1st row
  transparent: COLOR_PALETTE.transparent,
  white: COLOR_PALETTE.white,
  gray: COLOR_PALETTE.gray,
  black: COLOR_PALETTE.black,
  bronze: COLOR_PALETTE.bronze,
  // rest
  ...COMMON_ELEMENT_SHADES
};
var DEFAULT_ELEMENT_BACKGROUND_COLOR_PALETTE = {
  transparent: COLOR_PALETTE.transparent,
  white: COLOR_PALETTE.white,
  gray: COLOR_PALETTE.gray,
  black: COLOR_PALETTE.black,
  bronze: COLOR_PALETTE.bronze,
  ...COMMON_ELEMENT_SHADES
};
var rgbToHex2 = (r, g, b2, a2) => {
  const hex6 = `#${((1 << 24) + (r << 16) + (g << 8) + b2).toString(16).slice(1)}`;
  if (a2 !== void 0 && a2 < 1) {
    const alphaHex = Math.round(a2 * 255).toString(16).padStart(2, "0");
    return `${hex6}${alphaHex}`;
  }
  return hex6;
};
var isTransparent = (color) => {
  return tinycolor(color).getAlpha() === 0;
};

// packages/common/src/constants.ts
init_define_import_meta_env();
var supportsResizeObserver = typeof window !== "undefined" && "ResizeObserver" in window;
var DRAGGING_THRESHOLD = 10;
var LINE_CONFIRM_THRESHOLD = 8;
var SHIFT_LOCKING_ANGLE = Math.PI / 12;
var ENV = {
  TEST: "test",
  DEVELOPMENT: "development",
  PRODUCTION: "production"
};
var CJK_HAND_DRAWN_FALLBACK_FONT = "Xiaolai";
var WINDOWS_EMOJI_FALLBACK_FONT = "Segoe UI Emoji";
var FONT_FAMILY = {
  Virgil: 1,
  Helvetica: 2,
  Cascadia: 3,
  // leave 4 unused as it was historically used for Assistant (which we don't use anymore) or custom font (Obsidian)
  Excalifont: 5,
  Nunito: 6,
  "Lilita One": 7,
  "Comic Shanns": 8,
  "Liberation Sans": 9,
  Assistant: 10
};
var FONT_PROVIDER_SEPARATOR = ":";
var isCustomFontFamily = (fontFamily) => typeof fontFamily === "string";
var parseProviderFontFamily = (fontFamily) => {
  const separatorIndex = fontFamily.indexOf(FONT_PROVIDER_SEPARATOR);
  if (separatorIndex <= 0 || separatorIndex === fontFamily.length - 1) {
    return null;
  }
  return {
    providerId: fontFamily.slice(0, separatorIndex),
    familyName: fontFamily.slice(separatorIndex + 1)
  };
};
var CSS_FONT_FAMILY_PREFIX = "xf-";
var CSS_FONT_FAMILY_SLUG_LENGTH = 40;
var cssFontFamilies = /* @__PURE__ */ new Map();
var hashFontFamily = (fontFamily) => {
  let hash = 2166136261;
  for (let i = 0; i < fontFamily.length; i++) {
    hash ^= fontFamily.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
};
var getCustomFontCSSFamily = (fontFamily) => {
  let cssFamily = cssFontFamilies.get(fontFamily);
  if (cssFamily === void 0) {
    const familyName = parseProviderFontFamily(fontFamily)?.familyName ?? fontFamily;
    const slug = familyName.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, CSS_FONT_FAMILY_SLUG_LENGTH).replace(/^-+|-+$/g, "");
    cssFamily = `${CSS_FONT_FAMILY_PREFIX}${slug ? `${slug}-` : ""}${hashFontFamily(fontFamily)}`;
    cssFontFamilies.set(fontFamily, cssFamily);
  }
  return cssFamily;
};
var SANS_SERIF_GENERIC_FONT = "sans-serif";
var MONOSPACE_GENERIC_FONT = "monospace";
var FONT_FAMILY_GENERIC_FALLBACKS = {
  [SANS_SERIF_GENERIC_FONT]: 998,
  [MONOSPACE_GENERIC_FONT]: 999
};
var FONT_FAMILY_FALLBACKS = {
  [CJK_HAND_DRAWN_FALLBACK_FONT]: 100,
  ...FONT_FAMILY_GENERIC_FALLBACKS,
  [WINDOWS_EMOJI_FALLBACK_FONT]: 1e3
};
function getGenericFontFamilyFallback(fontFamily) {
  switch (fontFamily) {
    case FONT_FAMILY.Cascadia:
    case FONT_FAMILY["Comic Shanns"]:
      return MONOSPACE_GENERIC_FONT;
    default:
      return SANS_SERIF_GENERIC_FONT;
  }
}
var getFontFamilyFallbacks = (fontFamily) => {
  const genericFallbackFont = getGenericFontFamilyFallback(fontFamily);
  switch (fontFamily) {
    case FONT_FAMILY.Excalifont:
      return [
        CJK_HAND_DRAWN_FALLBACK_FONT,
        genericFallbackFont,
        WINDOWS_EMOJI_FALLBACK_FONT
      ];
    default:
      return [genericFallbackFont, WINDOWS_EMOJI_FALLBACK_FONT];
  }
};
var THEME = {
  LIGHT: "light",
  DARK: "dark"
};
var MIN_FONT_SIZE = 1;
var DEFAULT_FONT_SIZE = 20;
var STICKY_NOTE_MIN_FONT_SIZE = 16;
var STICKY_NOTE_MAX_FONT_SIZE = 512;
var STICKY_NOTE_FALLBACK_FONT_SIZE = 28;
var STICKY_NOTE_FONT_STEP = 2;
var STICKY_NOTE_PADDING = 16;
var STICKY_NOTE_FOOTER = {
  height: 20,
  fontSize: 12,
  fontFamily: "Helvetica, Arial, sans-serif",
  baselineFromBottom: 14,
  opacity: 1,
  minBodyWidthForYear: 80
};
var STICKY_NOTE_BODY_INSET_Y = STICKY_NOTE_PADDING * 2 + STICKY_NOTE_FOOTER.height;
var DEFAULT_STICKY_NOTE_SIZE = 250;
var STICKY_NOTE_MIN_SIZE = 75;
var DEFAULT_FONT_FAMILY = FONT_FAMILY.Excalifont;
var DEFAULT_TEXT_ALIGN = "left";
var TEXT_RENDERING = "optimizeLegibility";
var DEFAULT_VERTICAL_ALIGN = "top";
var DEFAULT_TRANSFORM_HANDLE_SPACING = 2;
var SIDE_RESIZING_THRESHOLD = 2 * DEFAULT_TRANSFORM_HANDLE_SPACING;
var EPSILON = 1e-5;
var DEFAULT_COLLISION_THRESHOLD = 2 * SIDE_RESIZING_THRESHOLD - EPSILON;
var IMAGE_MIME_TYPES = {
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  bmp: "image/bmp",
  ico: "image/x-icon",
  avif: "image/avif",
  jfif: "image/jfif"
};
var STRING_MIME_TYPES = {
  text: "text/plain",
  html: "text/html",
  json: "application/json",
  // excalidraw data
  excalidraw: "application/vnd.excalidraw+json",
  excalidrawClipboard: "application/vnd.excalidraw.clipboard+json",
  // LEGACY: fully-qualified library JSON data
  excalidrawlib: "application/vnd.excalidrawlib+json",
  // list of excalidraw library item ids
  excalidrawlibIds: "application/vnd.excalidrawlib.ids+json"
};
var MIME_TYPES = {
  ...STRING_MIME_TYPES,
  // image-encoded excalidraw data
  "excalidraw.svg": "image/svg+xml",
  "excalidraw.png": "image/png",
  // binary
  binary: "application/octet-stream",
  // image
  ...IMAGE_MIME_TYPES
};
var ALLOWED_PASTE_MIME_TYPES = [
  MIME_TYPES.text,
  MIME_TYPES.html,
  ...Object.values(IMAGE_MIME_TYPES)
];
var DEFAULT_ZOOM = Object.freeze({
  value: 1
});
var BOUND_TEXT_PADDING = 5;
var ARROW_LABEL_WIDTH_FRACTION = 0.7;
var ARROW_LABEL_FONT_SIZE_TO_MIN_WIDTH_RATIO = 11;
var VERTICAL_ALIGN = {
  TOP: "top",
  MIDDLE: "middle",
  BOTTOM: "bottom"
};
var TEXT_ALIGN = {
  LEFT: "left",
  CENTER: "center",
  RIGHT: "right"
};
var DEFAULT_PROPORTIONAL_RADIUS = 0.25;
var DEFAULT_ADAPTIVE_RADIUS = 32;
var ROUNDNESS = {
  // Used for legacy rounding (rectangles), which currently works the same
  // as PROPORTIONAL_RADIUS, but we need to differentiate for UI purposes and
  // forwards-compat.
  LEGACY: 1,
  // Used for linear elements & diamonds
  PROPORTIONAL_RADIUS: 2,
  // Current default algorithm for rectangles, using fixed pixel radius.
  // It's working similarly to a regular border-radius, but attemps to make
  // radius visually similar across differnt element sizes, especially
  // very large and very small elements.
  //
  // NOTE right now we don't allow configuration and use a constant radius
  // (see DEFAULT_ADAPTIVE_RADIUS constant)
  ADAPTIVE_RADIUS: 3
};
var ROUGHNESS = {
  architect: 0,
  artist: 1,
  cartoonist: 2
};
var STROKE_WIDTH = {
  thin: 1,
  medium: 2,
  bold: 4,
  extraBold: 8
  // unused (may be introduced in the future)
};
var DEFAULT_ELEMENT_STROKE_WIDTH_KEY = "medium";
var DEFAULT_ELEMENT_PROPS = {
  strokeColor: COLOR_PALETTE.black,
  backgroundColor: COLOR_PALETTE.transparent,
  fillStyle: "solid",
  strokeWidth: STROKE_WIDTH[DEFAULT_ELEMENT_STROKE_WIDTH_KEY],
  strokeStyle: "solid",
  roughness: ROUGHNESS.artist,
  opacity: 100,
  locked: false
};
var ORIG_ID = Symbol.for("__test__originalId__");
var LINE_POLYGON_POINT_MERGE_DISTANCE = 20;
var DEFAULT_STROKE_STREAMLINE = 0.5;

// packages/common/src/font-metadata.ts
init_define_import_meta_env();
var FONT_METADATA = {
  [FONT_FAMILY.Excalifont]: {
    metrics: {
      unitsPerEm: 1e3,
      ascender: 886,
      descender: -374,
      lineHeight: 1.25
    }
  },
  [FONT_FAMILY.Nunito]: {
    metrics: {
      unitsPerEm: 1e3,
      ascender: 1011,
      descender: -353,
      lineHeight: 1.25
    }
  },
  [FONT_FAMILY["Lilita One"]]: {
    metrics: {
      unitsPerEm: 1e3,
      ascender: 923,
      descender: -220,
      lineHeight: 1.15
    }
  },
  [FONT_FAMILY["Comic Shanns"]]: {
    metrics: {
      unitsPerEm: 1e3,
      ascender: 750,
      descender: -250,
      lineHeight: 1.25
    }
  },
  [FONT_FAMILY.Virgil]: {
    metrics: {
      unitsPerEm: 1e3,
      ascender: 886,
      descender: -374,
      lineHeight: 1.25
    },
    deprecated: true
  },
  [FONT_FAMILY.Helvetica]: {
    metrics: {
      unitsPerEm: 2048,
      ascender: 1577,
      descender: -471,
      lineHeight: 1.15
    },
    deprecated: true,
    local: true
  },
  [FONT_FAMILY.Cascadia]: {
    metrics: {
      unitsPerEm: 2048,
      ascender: 1900,
      descender: -480,
      lineHeight: 1.2
    },
    deprecated: true
  },
  [FONT_FAMILY["Liberation Sans"]]: {
    metrics: {
      unitsPerEm: 2048,
      ascender: 1854,
      descender: -434,
      lineHeight: 1.15
    },
    private: true
  },
  [FONT_FAMILY.Assistant]: {
    metrics: {
      unitsPerEm: 2048,
      ascender: 1021,
      descender: -287,
      lineHeight: 1.25
    },
    private: true
  },
  [FONT_FAMILY_FALLBACKS.Xiaolai]: {
    metrics: {
      unitsPerEm: 1e3,
      ascender: 880,
      descender: -144,
      lineHeight: 1.25
    },
    fallback: true
  },
  [FONT_FAMILY_FALLBACKS["Segoe UI Emoji"]]: {
    metrics: {
      // reusing Excalifont metrics
      unitsPerEm: 1e3,
      ascender: 886,
      descender: -374,
      lineHeight: 1.25
    },
    local: true,
    fallback: true
  }
};
Object.freeze(FONT_METADATA);
var customFontMetadata = /* @__PURE__ */ new Map();
var getFontMetadata = (fontFamily) => (isCustomFontFamily(fontFamily) ? customFontMetadata.get(fontFamily) : FONT_METADATA[fontFamily]) ?? FONT_METADATA[DEFAULT_FONT_FAMILY];
var getLineHeight = (fontFamily) => {
  const { lineHeight } = getFontMetadata(fontFamily).metrics;
  return lineHeight;
};

// packages/common/src/queue.ts
init_define_import_meta_env();

// packages/common/src/utils.ts
init_define_import_meta_env();
var getFontFamilyString = ({
  fontFamily
}) => {
  if (isCustomFontFamily(fontFamily)) {
    const fallbacks = getFontFamilyFallbacks(fontFamily);
    return `${getCustomFontCSSFamily(fontFamily)}${fallbacks.map((x) => `, ${x}`).join("")}`;
  }
  for (const [fontFamilyString, id] of Object.entries(FONT_FAMILY)) {
    if (id === fontFamily) {
      return `${fontFamilyString}${getFontFamilyFallbacks(id).map((x) => `, ${x}`).join("")}`;
    }
  }
  return WINDOWS_EMOJI_FALLBACK_FONT;
};
var getFontString = ({
  fontSize,
  fontFamily
}) => {
  return `${fontSize}px ${getFontFamilyString({ fontFamily })}`;
};
var RS_LTR_CHARS = "A-Za-z\xC0-\xD6\xD8-\xF6\xF8-\u02B8\u0300-\u0590\u0800-\u1FFF\u2C00-\uFB1C\uFDFE-\uFE6F\uFEFD-\uFFFF";
var RS_RTL_CHARS = "\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC";
var RE_RTL_CHECK = new RegExp(`^[^${RS_LTR_CHARS}]*[${RS_RTL_CHARS}]`);
var RE_RTL_CHARS = new RegExp(`[${RS_RTL_CHARS}]`);
var getUpdatedTimestamp = () => isTestEnv() ? 1 : Date.now();
var arrayToMap = (items) => {
  if (items instanceof Map) {
    return items;
  }
  return items.reduce((acc, element) => {
    acc.set(typeof element === "string" ? element : element.id, element);
    return acc;
  }, /* @__PURE__ */ new Map());
};
var toIterable = (values) => {
  return Array.isArray(values) ? values : values.values();
};
var toArray = (values) => {
  return Array.isArray(values) ? values : Array.from(toIterable(values));
};
var isTestEnv = () => define_import_meta_env_default.MODE === ENV.TEST;
var isDevEnv = () => define_import_meta_env_default.MODE === ENV.DEVELOPMENT;
var isProdEnv = () => define_import_meta_env_default.MODE === ENV.PRODUCTION;
var _defaultIsShallowComparatorFallback = (a2, b2) => {
  if (Array.isArray(a2) && Array.isArray(b2) && a2.length === 0 && b2.length === 0) {
    return true;
  }
  return a2 === b2;
};
var isShallowEqual = (objA, objB, comparators, debug = false) => {
  const aKeys = Object.keys(objA);
  const bKeys = Object.keys(objB);
  if (aKeys.length !== bKeys.length) {
    if (debug) {
      console.warn(
        `%cisShallowEqual: objects don't have same properties ->`,
        "color: #8B4000",
        objA,
        objB
      );
    }
    return false;
  }
  if (comparators && Array.isArray(comparators)) {
    for (const key of comparators) {
      const ret = objA[key] === objB[key] || _defaultIsShallowComparatorFallback(objA[key], objB[key]);
      if (!ret) {
        if (debug) {
          console.warn(
            `%cisShallowEqual: ${key} not equal ->`,
            "color: #8B4000",
            objA[key],
            objB[key]
          );
        }
        return false;
      }
    }
    return true;
  }
  return aKeys.every((key) => {
    const comparator = comparators?.[key];
    const ret = comparator ? comparator(objA[key], objB[key]) : objA[key] === objB[key] || _defaultIsShallowComparatorFallback(objA[key], objB[key]);
    if (!ret && debug) {
      console.warn(
        `%cisShallowEqual: ${key} not equal ->`,
        "color: #8B4000",
        objA[key],
        objB[key]
      );
    }
    return ret;
  });
};
var isDeepEqual = (a2, b2, opts) => _isDeepEqual(a2, b2, opts?.ignoreUndefined ?? false);
var isPlainObject = (value) => {
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};
var _isDeepEqual = (a2, b2, ignoreUndefined) => {
  if (a2 === b2) {
    return true;
  }
  if (typeof a2 !== "object" || typeof b2 !== "object" || a2 === null || b2 === null || Array.isArray(a2) !== Array.isArray(b2)) {
    return false;
  }
  if (Array.isArray(a2)) {
    const arrayB = b2;
    if (a2.length !== arrayB.length) {
      return false;
    }
    for (let i = 0; i < a2.length; i++) {
      if (!_isDeepEqual(a2[i], arrayB[i], ignoreUndefined)) {
        return false;
      }
    }
    return true;
  }
  const isPlain = isPlainObject(a2);
  if (isPlain !== isPlainObject(b2)) {
    return false;
  }
  if (isPlain) {
    const objectA = a2;
    const objectB = b2;
    let keysA = 0;
    for (const key of Object.keys(objectA)) {
      if (ignoreUndefined && objectA[key] === void 0) {
        continue;
      }
      if (!ignoreUndefined && !Object.prototype.hasOwnProperty.call(objectB, key) || !_isDeepEqual(objectA[key], objectB[key], ignoreUndefined)) {
        return false;
      }
      keysA++;
    }
    let keysB = 0;
    for (const key of Object.keys(objectB)) {
      if (!ignoreUndefined || objectB[key] !== void 0) {
        keysB++;
      }
    }
    return keysA === keysB;
  }
  if (a2 instanceof Map) {
    if (!(b2 instanceof Map) || a2.size !== b2.size) {
      return false;
    }
    for (const [key, value] of a2) {
      if (!b2.has(key) || !_isDeepEqual(value, b2.get(key), ignoreUndefined)) {
        return false;
      }
    }
    return true;
  }
  if (a2 instanceof Set) {
    if (!(b2 instanceof Set) || a2.size !== b2.size) {
      return false;
    }
    for (const value of a2) {
      if (!b2.has(value)) {
        return false;
      }
    }
    return true;
  }
  if (a2 instanceof Date) {
    return b2 instanceof Date && Object.is(a2.getTime(), b2.getTime());
  }
  return false;
};
var assertNever = (value, message, softAssert) => {
  if (!message) {
    return value;
  }
  if (softAssert) {
    console.error(message);
    return value;
  }
  throw new Error(message);
};
function invariant(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}
var cloneJSON = (obj) => JSON.parse(JSON.stringify(obj));
var normalizeEOL = (str) => {
  return str.replace(/\r?\n|\r/g, "\n");
};
function toBrandedType(value) {
  return value;
}
var isAnyTrue = (...args) => Math.max(...args.map((arg) => arg ? 1 : 0)) > 0;
var isReadonlyArray = (value) => {
  return Array.isArray(value);
};
var sizeOf = (value) => {
  return isReadonlyArray(value) ? value.length : value instanceof Map || value instanceof Set ? value.size : Object.keys(value).length;
};
var FEATURE_FLAGS_STORAGE_KEY = "excalidraw-feature-flags";
var DEFAULT_FEATURE_FLAGS = {
  COMPLEX_BINDINGS: false
};
var featureFlags = null;
var getFeatureFlag = (flag) => {
  if (!featureFlags) {
    try {
      const serializedFlags = localStorage.getItem(FEATURE_FLAGS_STORAGE_KEY);
      if (serializedFlags) {
        const flags = JSON.parse(serializedFlags);
        featureFlags = flags ?? DEFAULT_FEATURE_FLAGS;
      }
    } catch {
    }
  }
  return (featureFlags || DEFAULT_FEATURE_FLAGS)[flag];
};

// packages/common/src/keys.ts
init_define_import_meta_env();

// packages/common/src/editorInterface.ts
init_define_import_meta_env();
var MQ_MAX_MOBILE = 599;
var MQ_MIN_TABLET = MQ_MAX_MOBILE + 1;
var ua = typeof navigator === "undefined" ? void 0 : navigator;
var uaPlatform = ua?.platform ?? "";
var uaString = ua?.userAgent ?? "";
var isDarwin = /Mac|iPod|iPhone|iPad/.test(uaPlatform);
var isWindows = /^Win/.test(uaPlatform);
var isAndroid = /\b(android)\b/i.test(uaString);
var isFirefox = typeof window !== "undefined" && "netscape" in window && uaString.indexOf("rv:") > 1 && uaString.indexOf("Gecko") > 1;
var isChrome = uaString.indexOf("Chrome") !== -1;
var isSafari = !isChrome && uaString.indexOf("Safari") !== -1;
var isIOS = /iPad|iPhone/i.test(uaPlatform) || // iPadOS 13+
uaString.includes("Mac") && typeof document !== "undefined" && "ontouchend" in document;

// packages/common/src/keys.ts
var CODES = {
  EQUAL: "Equal",
  MINUS: "Minus",
  NUM_ADD: "NumpadAdd",
  NUM_SUBTRACT: "NumpadSubtract",
  NUM_ZERO: "Numpad0",
  BRACKET_RIGHT: "BracketRight",
  BRACKET_LEFT: "BracketLeft",
  ONE: "Digit1",
  TWO: "Digit2",
  THREE: "Digit3",
  NINE: "Digit9",
  QUOTE: "Quote",
  ZERO: "Digit0",
  SLASH: "Slash",
  C: "KeyC",
  D: "KeyD",
  H: "KeyH",
  V: "KeyV",
  Z: "KeyZ",
  Y: "KeyY",
  R: "KeyR",
  S: "KeyS",
  W: "KeyW"
};
var KEYS = {
  ARROW_DOWN: "ArrowDown",
  ARROW_LEFT: "ArrowLeft",
  ARROW_RIGHT: "ArrowRight",
  ARROW_UP: "ArrowUp",
  PAGE_UP: "PageUp",
  PAGE_DOWN: "PageDown",
  BACKSPACE: "Backspace",
  ALT: "Alt",
  SHIFT: "Shift",
  CTRL_OR_CMD: isDarwin ? "metaKey" : "ctrlKey",
  DELETE: "Delete",
  ENTER: "Enter",
  ESCAPE: "Escape",
  QUESTION_MARK: "?",
  SPACE: " ",
  TAB: "Tab",
  CHEVRON_LEFT: "<",
  CHEVRON_RIGHT: ">",
  PERIOD: ".",
  COMMA: ",",
  SUBTRACT: "-",
  SLASH: "/",
  A: "a",
  B: "b",
  C: "c",
  D: "d",
  E: "e",
  F: "f",
  G: "g",
  H: "h",
  I: "i",
  L: "l",
  N: "n",
  O: "o",
  P: "p",
  Q: "q",
  R: "r",
  S: "s",
  T: "t",
  V: "v",
  X: "x",
  Y: "y",
  Z: "z",
  K: "k",
  W: "w",
  0: "0",
  1: "1",
  2: "2",
  3: "3",
  4: "4",
  5: "5",
  6: "6",
  7: "7",
  8: "8",
  9: "9"
};
var KeyCodeMap = /* @__PURE__ */ new Map([
  [KEYS.Z, CODES.Z],
  [KEYS.Y, CODES.Y],
  [KEYS.W, CODES.W]
]);
var shouldRotateWithDiscreteAngle = (event) => event.shiftKey;

// packages/common/src/points.ts
init_define_import_meta_env();
var getSizeFromPoints = (points) => {
  const xs = points.map((point) => point[0]);
  const ys = points.map((point) => point[1]);
  return {
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys)
  };
};
var getGridPoint = (x, y, gridSize) => {
  if (gridSize) {
    return pointFrom(
      Math.round(x / gridSize) * gridSize,
      Math.round(y / gridSize) * gridSize
    );
  }
  return pointFrom(x, y);
};

// packages/common/src/promise-pool.ts
init_define_import_meta_env();
var import_es6_promise_pool = __toESM(require_es6_promise_pool(), 1);

// packages/common/src/random.ts
init_define_import_meta_env();

// node_modules/.pnpm/nanoid@3.3.8/node_modules/nanoid/index.js
init_define_import_meta_env();
import crypto from "crypto";

// node_modules/.pnpm/nanoid@3.3.8/node_modules/nanoid/url-alphabet/index.js
init_define_import_meta_env();
var urlAlphabet = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";

// node_modules/.pnpm/nanoid@3.3.8/node_modules/nanoid/index.js
var POOL_SIZE_MULTIPLIER = 128;
var pool;
var poolOffset;
var fillPool = (bytes) => {
  if (!pool || pool.length < bytes) {
    pool = Buffer.allocUnsafe(bytes * POOL_SIZE_MULTIPLIER);
    crypto.randomFillSync(pool);
    poolOffset = 0;
  } else if (poolOffset + bytes > pool.length) {
    crypto.randomFillSync(pool);
    poolOffset = 0;
  }
  poolOffset += bytes;
};
var nanoid = (size = 21) => {
  fillPool(size |= 0);
  let id = "";
  for (let i = poolOffset - size; i < poolOffset; i++) {
    id += urlAlphabet[pool[i] & 63];
  }
  return id;
};

// packages/common/src/random.ts
var random = new Random(Date.now());
var testIdBase = 0;
var randomInteger = () => Math.floor(random.next() * 2 ** 31);
var randomId = () => isTestEnv() ? `id${testIdBase++}` : nanoid();

// packages/common/src/url.ts
init_define_import_meta_env();
var import_sanitize_url = __toESM(require_dist(), 1);

// packages/common/src/types.ts
init_define_import_meta_env();

// packages/common/src/emitter.ts
init_define_import_meta_env();

// packages/common/src/appEventBus.ts
init_define_import_meta_env();

// packages/common/src/versionedSnapshotStore.ts
init_define_import_meta_env();

// packages/common/debug.ts
init_define_import_meta_env();
var lessPrecise = (num, precision = 5) => parseFloat(num.toPrecision(precision));
var getAvgFrameTime = (times) => lessPrecise(times.reduce((a2, b2) => a2 + b2) / times.length);
var Debug = class _Debug {
  static DEBUG_LOG_TIMES = true;
  static TIMES_AGGR = {};
  static TIMES_AVG = {};
  static LAST_DEBUG_LOG_CALL = 0;
  static DEBUG_LOG_INTERVAL_ID = null;
  static LAST_FRAME_TIMESTAMP = 0;
  static FRAME_COUNT = 0;
  static ANIMATION_FRAME_ID = null;
  static scheduleAnimationFrame = () => {
    if (_Debug.DEBUG_LOG_INTERVAL_ID !== null) {
      _Debug.ANIMATION_FRAME_ID = requestAnimationFrame((timestamp) => {
        if (_Debug.LAST_FRAME_TIMESTAMP !== timestamp) {
          _Debug.LAST_FRAME_TIMESTAMP = timestamp;
          _Debug.FRAME_COUNT++;
        }
        if (_Debug.DEBUG_LOG_INTERVAL_ID !== null) {
          _Debug.scheduleAnimationFrame();
        }
      });
    }
  };
  static setupInterval = () => {
    if (_Debug.DEBUG_LOG_INTERVAL_ID === null) {
      console.info("%c(starting perf recording)", "color: lime");
      _Debug.DEBUG_LOG_INTERVAL_ID = window.setInterval(_Debug.debugLogger, 1e3);
      _Debug.scheduleAnimationFrame();
    }
    _Debug.LAST_DEBUG_LOG_CALL = Date.now();
  };
  static debugLogger = () => {
    if (_Debug.DEBUG_LOG_TIMES) {
      for (const [name, { t, times }] of Object.entries(_Debug.TIMES_AGGR)) {
        if (times.length) {
          console.info(
            name,
            lessPrecise(times.reduce((a2, b2) => a2 + b2)),
            times.sort((a2, b2) => a2 - b2).map((x) => lessPrecise(x))
          );
          _Debug.TIMES_AGGR[name] = { t, times: [] };
        }
      }
      for (const [name, { t, times, avg }] of Object.entries(_Debug.TIMES_AVG)) {
        if (times.length) {
          const totalTime = times.reduce((a2, b2) => a2 + b2);
          const avgFrameTime = lessPrecise(totalTime / _Debug.FRAME_COUNT);
          console.info(
            name,
            `- ${times.length} calls - ${avgFrameTime}ms/frame across ${_Debug.FRAME_COUNT} frames (${lessPrecise(
              avgFrameTime / 16.67 * 100,
              1
            )}% of frame budget)`
          );
          _Debug.TIMES_AVG[name] = {
            t,
            times: [],
            avg: avg != null ? getAvgFrameTime([avg, avgFrameTime]) : avgFrameTime
          };
        }
      }
    }
    _Debug.FRAME_COUNT = 0;
    if (Date.now() - _Debug.LAST_DEBUG_LOG_CALL > 600 && _Debug.DEBUG_LOG_INTERVAL_ID !== null) {
      console.info("%c(stopping perf recording)", "color: red");
      window.clearInterval(_Debug.DEBUG_LOG_INTERVAL_ID);
      window.cancelAnimationFrame(_Debug.ANIMATION_FRAME_ID);
      _Debug.ANIMATION_FRAME_ID = null;
      _Debug.FRAME_COUNT = 0;
      _Debug.LAST_FRAME_TIMESTAMP = 0;
      _Debug.DEBUG_LOG_INTERVAL_ID = null;
      _Debug.TIMES_AGGR = {};
      _Debug.TIMES_AVG = {};
    }
  };
  static logTime = (time, name = "default") => {
    _Debug.setupInterval();
    const now = performance.now();
    const { t, times } = _Debug.TIMES_AGGR[name] = _Debug.TIMES_AGGR[name] || {
      t: 0,
      times: []
    };
    if (t) {
      times.push(time != null ? time : now - t);
    }
    _Debug.TIMES_AGGR[name].t = now;
  };
  static logTimeAverage = (time, name = "default") => {
    _Debug.setupInterval();
    const now = performance.now();
    const { t, times } = _Debug.TIMES_AVG[name] = _Debug.TIMES_AVG[name] || {
      t: 0,
      times: []
    };
    if (t) {
      times.push(time != null ? time : now - t);
    }
    _Debug.TIMES_AVG[name].t = now;
  };
  static logWrapper = (type) => (fn, name = "default") => {
    return (...args) => {
      const t0 = performance.now();
      const ret = fn(...args);
      _Debug[type](performance.now() - t0, name);
      return ret;
    };
  };
  static logTimeWrap = _Debug.logWrapper("logTime");
  static logTimeAverageWrap = _Debug.logWrapper("logTimeAverage");
  static perfWrap = (fn, name = "default") => {
    return (...args) => {
      console.time(name);
      const ret = fn(...args);
      console.timeEnd(name);
      return ret;
    };
  };
  static CHANGED_CACHE = {};
  static logChanged(name, obj) {
    const prev = _Debug.CHANGED_CACHE[name];
    _Debug.CHANGED_CACHE[name] = obj;
    if (!prev) {
      return;
    }
    const allKeys = /* @__PURE__ */ new Set([...Object.keys(prev), ...Object.keys(obj)]);
    const changed = {};
    for (const key of allKeys) {
      const prevVal = prev[key];
      const nextVal = obj[key];
      if (!deepEqual(prevVal, nextVal)) {
        changed[key] = { prev: prevVal, next: nextVal };
      }
    }
    if (Object.keys(changed).length > 0) {
      console.info(`[${name}] changed:`, changed);
    }
  }
};
function deepEqual(a2, b2) {
  if (Object.is(a2, b2)) {
    return true;
  }
  if (a2 === null || b2 === null || typeof a2 !== "object" || typeof b2 !== "object") {
    return false;
  }
  if (Array.isArray(a2) !== Array.isArray(b2)) {
    return false;
  }
  const keysA = Object.keys(a2);
  const keysB = Object.keys(b2);
  if (keysA.length !== keysB.length) {
    return false;
  }
  for (const key of keysA) {
    if (!deepEqual(
      a2[key],
      b2[key]
    )) {
      return false;
    }
  }
  return true;
}

// packages/element/src/sizeHelpers.ts
init_define_import_meta_env();

// packages/element/src/typeChecks.ts
init_define_import_meta_env();

// packages/element/src/ellipseArc.ts
init_define_import_meta_env();
var FULL_TURN = Math.PI * 2;
var TOLERANCE = 1e-6;
var DEFAULT_ELLIPSE_ARC_START = Math.PI * 3 / 2;
var isPartialEllipseArc = (arc) => !!arc && arc.sweep < FULL_TURN - TOLERANCE;
var normalizeEllipseArc = (arc) => {
  if (!arc || typeof arc.start !== "number" || typeof arc.sweep !== "number" || !Number.isFinite(arc.start) || !(arc.sweep > 0)) {
    return null;
  }
  const start = (arc.start % FULL_TURN + FULL_TURN) % FULL_TURN;
  if (arc.sweep < FULL_TURN - TOLERANCE) {
    return { start, sweep: arc.sweep };
  }
  return Math.abs(start - DEFAULT_ELLIPSE_ARC_START) < TOLERANCE ? null : { start, sweep: FULL_TURN };
};
var ellipseArcIncludesAngle = (arc, angle2, tolerance = 1e-9) => {
  const fromStart = ((angle2 - arc.start) % FULL_TURN + FULL_TURN) % FULL_TURN;
  return fromStart <= arc.sweep + tolerance || fromStart >= FULL_TURN - tolerance;
};

// packages/element/src/typeChecks.ts
var isImageElement = (element) => {
  return !!element && element.type === "image";
};
var isEmbeddableElement = (element) => {
  return !!element && element.type === "embeddable";
};
var isIframeElement = (element) => {
  return !!element && element.type === "iframe";
};
var isIframeLikeElement = (element) => {
  return !!element && (element.type === "iframe" || element.type === "embeddable");
};
var isTextElement = (element) => {
  return element != null && element.type === "text";
};
var isStickyNoteElement = (element) => {
  return element != null && element.type === "stickynote";
};
var isFrameLikeElement = (element) => {
  return element != null && (element.type === "frame" || element.type === "magicframe");
};
var isFreeDrawElement = (element) => {
  return element != null && isFreeDrawElementType(element.type);
};
var isFreeDrawElementType = (elementType) => {
  return elementType === "freedraw";
};
var isEllipseArcElement = (element) => {
  return element != null && element.type === "ellipse" && // elements from older clients come without the property
  isPartialEllipseArc(element.arc);
};
var isLinearElement = (element) => {
  return element != null && isLinearElementType(element.type);
};
var isLineElement = (element) => {
  return element != null && element.type === "line";
};
var isArrowElement = (element) => {
  return element != null && element.type === "arrow";
};
var isElbowArrow = (element) => {
  return isArrowElement(element) && element.elbowed;
};
var isLinearElementType = (elementType) => {
  return elementType === "arrow" || elementType === "line";
};
var isBindingElement = (element, includeLocked = true) => {
  return element != null && (!element.locked || includeLocked === true) && isBindingElementType(element.type);
};
var isBindingElementType = (elementType) => {
  return elementType === "arrow";
};
var isBindableElement = (element, includeLocked = true) => {
  return element != null && (!element.locked || includeLocked === true) && (element.type === "rectangle" || element.type === "stickynote" || element.type === "diamond" || element.type === "ellipse" || element.type === "image" || element.type === "iframe" || element.type === "embeddable" || element.type === "frame" || element.type === "magicframe" || element.type === "text" && !element.containerId);
};
var isRectanguloidElement = (element) => {
  return element != null && (element.type === "rectangle" || element.type === "stickynote" || element.type === "diamond" || element.type === "image" || element.type === "iframe" || element.type === "embeddable" || element.type === "frame" || element.type === "magicframe" || element.type === "text" && !element.containerId);
};
var isRectangularElement = (element) => {
  return element != null && (element.type === "rectangle" || element.type === "stickynote" || element.type === "image" || element.type === "text" || element.type === "iframe" || element.type === "embeddable" || element.type === "frame" || element.type === "magicframe" || element.type === "freedraw");
};
var isTextBindableContainer = (element, includeLocked = true) => {
  return element != null && (!element.locked || includeLocked === true) && (element.type === "rectangle" || element.type === "stickynote" || element.type === "diamond" || element.type === "ellipse" || isArrowElement(element));
};
var hasBoundTextElement = (element) => {
  return isTextBindableContainer(element) && !!element.boundElements?.some(({ type }) => type === "text");
};
var isBoundToContainer = (element) => {
  return element !== null && "containerId" in element && element.containerId !== null && isTextElement(element);
};
var canBecomePolygon = (points) => {
  return points.length > 3 || // 3-point polygons can't have all points in a single line
  points.length === 3 && !pointsEqual(points[0], points[points.length - 1]);
};

// packages/element/src/sizeHelpers.ts
var getPositionAfterHeightChange = (element, nextHeight, anchor = "top") => {
  const delta = (element.height - nextHeight) / 2;
  if (anchor === "center") {
    return { x: element.x, y: element.y + delta };
  }
  const sin = Math.sin(element.angle);
  const cos = Math.cos(element.angle);
  if (anchor === "bottom") {
    return {
      x: element.x - delta * sin,
      y: element.y + delta * (1 + cos)
    };
  }
  return {
    x: element.x + delta * sin,
    y: element.y + delta * (1 - cos)
  };
};
var getLockedLinearCursorAlignSize = (originX, originY, x, y, customAngle) => {
  let width = x - originX;
  let height = y - originY;
  const angle2 = Math.atan2(height, width);
  let lockedAngle = Math.round(angle2 / SHIFT_LOCKING_ANGLE) * SHIFT_LOCKING_ANGLE;
  if (customAngle) {
    const lower = Math.floor(customAngle / SHIFT_LOCKING_ANGLE) * SHIFT_LOCKING_ANGLE;
    if (radiansBetweenAngles(
      angle2,
      lower,
      lower + SHIFT_LOCKING_ANGLE
    )) {
      if (radiansDifference(angle2, customAngle) < SHIFT_LOCKING_ANGLE / 6) {
        lockedAngle = customAngle;
      } else if (normalizeRadians(angle2) > normalizeRadians(customAngle)) {
        lockedAngle = lower + SHIFT_LOCKING_ANGLE;
      } else {
        lockedAngle = lower;
      }
    }
  }
  if (lockedAngle === 0) {
    height = 0;
  } else if (lockedAngle === Math.PI / 2) {
    width = 0;
  } else {
    const a1 = Math.tan(lockedAngle);
    const b1 = -1;
    const c1 = originY - a1 * originX;
    const a2 = -1 / a1;
    const b2 = -1;
    const c2 = y - a2 * x;
    const intersectX = (b1 * c2 - b2 * c1) / (a1 * b2 - a2 * b1);
    const intersectY = (c1 * a2 - c2 * a1) / (a1 * b2 - a2 * b1);
    width = intersectX - originX;
    height = intersectY - originY;
  }
  return { width, height };
};

// packages/element/src/sceneElements.ts
var isNonDeletedElement = (element) => !element.isDeleted;

// packages/element/src/align.ts
init_define_import_meta_env();

// packages/element/src/binding.ts
init_define_import_meta_env();

// packages/element/src/collision.ts
init_define_import_meta_env();

// packages/element/src/utils.ts
init_define_import_meta_env();

// packages/element/src/bounds.ts
init_define_import_meta_env();

// packages/sloppy/src/index.ts
init_define_import_meta_env();

// packages/sloppy/src/rough.ts
init_define_import_meta_env();

// packages/sloppy/src/canvas.ts
init_define_import_meta_env();

// packages/sloppy/src/generator.ts
init_define_import_meta_env();

// packages/sloppy/src/renderer.ts
init_define_import_meta_env();

// packages/sloppy/src/fillers/filler.ts
init_define_import_meta_env();

// packages/sloppy/src/fillers/hachureFiller.ts
init_define_import_meta_env();

// packages/sloppy/src/fillers/scanLineHachure.ts
init_define_import_meta_env();

// packages/sloppy/src/hachure.ts
init_define_import_meta_env();
function rotatePoints(points, center, degrees) {
  if (points && points.length) {
    const [cx, cy] = center;
    const angle2 = Math.PI / 180 * degrees;
    const cos = Math.cos(angle2);
    const sin = Math.sin(angle2);
    for (const p of points) {
      const [x, y] = p;
      p[0] = (x - cx) * cos - (y - cy) * sin + cx;
      p[1] = (x - cx) * sin + (y - cy) * cos + cy;
    }
  }
}
function rotateLines(lines, center, degrees) {
  const points = [];
  lines.forEach((line3) => points.push(...line3));
  rotatePoints(points, center, degrees);
}
function areSamePoints(p1, p2) {
  return p1[0] === p2[0] && p1[1] === p2[1];
}
function hachureLines(polygons, hachureGap, hachureAngle, hachureStepOffset = 1) {
  const angle2 = hachureAngle;
  const gap = Math.max(hachureGap, 0.1);
  const polygonList = polygons[0] && polygons[0][0] && typeof polygons[0][0] === "number" ? [polygons] : polygons;
  const rotationCenter = [0, 0];
  if (angle2) {
    for (const polygon3 of polygonList) {
      rotatePoints(polygon3, rotationCenter, angle2);
    }
  }
  const lines = straightHachureLines(polygonList, gap, hachureStepOffset);
  if (angle2) {
    for (const polygon3 of polygonList) {
      rotatePoints(polygon3, rotationCenter, -angle2);
    }
    rotateLines(lines, rotationCenter, -angle2);
  }
  return lines;
}
function straightHachureLines(polygons, gap, hachureStepOffset) {
  const vertexArray = [];
  for (const polygon3 of polygons) {
    const vertices = [...polygon3];
    if (!areSamePoints(vertices[0], vertices[vertices.length - 1])) {
      vertices.push([vertices[0][0], vertices[0][1]]);
    }
    if (vertices.length > 2) {
      vertexArray.push(vertices);
    }
  }
  const lines = [];
  gap = Math.max(gap, 0.1);
  const edges = [];
  for (const vertices of vertexArray) {
    for (let i = 0; i < vertices.length - 1; i++) {
      const p1 = vertices[i];
      const p2 = vertices[i + 1];
      if (p1[1] !== p2[1]) {
        const ymin = Math.min(p1[1], p2[1]);
        edges.push({
          ymin,
          ymax: Math.max(p1[1], p2[1]),
          x: ymin === p1[1] ? p1[0] : p2[0],
          islope: (p2[0] - p1[0]) / (p2[1] - p1[1])
        });
      }
    }
  }
  edges.sort((e1, e2) => {
    if (e1.ymin < e2.ymin) {
      return -1;
    }
    if (e1.ymin > e2.ymin) {
      return 1;
    }
    if (e1.x < e2.x) {
      return -1;
    }
    if (e1.x > e2.x) {
      return 1;
    }
    if (e1.ymax === e2.ymax) {
      return 0;
    }
    return (e1.ymax - e2.ymax) / Math.abs(e1.ymax - e2.ymax);
  });
  if (!edges.length) {
    return lines;
  }
  let activeEdges = [];
  let y = edges[0].ymin;
  let iteration = 0;
  while (activeEdges.length || edges.length) {
    if (edges.length) {
      let ix = -1;
      for (let i = 0; i < edges.length; i++) {
        if (edges[i].ymin > y) {
          break;
        }
        ix = i;
      }
      const removed = edges.splice(0, ix + 1);
      removed.forEach((edge) => {
        activeEdges.push({ s: y, edge });
      });
    }
    activeEdges = activeEdges.filter((ae2) => {
      if (ae2.edge.ymax <= y) {
        return false;
      }
      return true;
    });
    activeEdges.sort((ae1, ae2) => {
      if (ae1.edge.x === ae2.edge.x) {
        return 0;
      }
      return (ae1.edge.x - ae2.edge.x) / Math.abs(ae1.edge.x - ae2.edge.x);
    });
    if (hachureStepOffset !== 1 || iteration % gap === 0) {
      if (activeEdges.length > 1) {
        for (let i = 0; i < activeEdges.length; i = i + 2) {
          const nexti = i + 1;
          if (nexti >= activeEdges.length) {
            break;
          }
          const ce2 = activeEdges[i].edge;
          const ne = activeEdges[nexti].edge;
          lines.push([
            [Math.round(ce2.x), y],
            [Math.round(ne.x), y]
          ]);
        }
      }
    }
    y += hachureStepOffset;
    activeEdges.forEach((ae2) => {
      ae2.edge.x = ae2.edge.x + hachureStepOffset * ae2.edge.islope;
    });
    iteration++;
  }
  return lines;
}

// packages/sloppy/src/fillers/scanLineHachure.ts
function polygonHachureLines(polygonList, o) {
  const angle2 = o.hachureAngle + 90;
  let gap = o.hachureGap;
  if (gap < 0) {
    gap = o.strokeWidth * 4;
  }
  gap = Math.max(gap, 0.1);
  let skipOffset = 1;
  if (o.roughness >= 1) {
    if ((o.randomizer?.next() || Math.random()) > 0.7) {
      skipOffset = gap;
    }
  }
  return hachureLines(polygonList, gap, angle2, skipOffset || 1);
}

// packages/sloppy/src/fillers/hachureFiller.ts
var HachureFiller = class {
  helper;
  constructor(helper2) {
    this.helper = helper2;
  }
  fillPolygons(polygonList, o) {
    return this._fillPolygons(polygonList, o);
  }
  _fillPolygons(polygonList, o) {
    const lines = polygonHachureLines(polygonList, o);
    const ops = this.renderLines(lines, o);
    return { type: "fillSketch", ops };
  }
  renderLines(lines, o) {
    const ops = [];
    for (const line3 of lines) {
      ops.push(
        ...this.helper.doubleLineOps(
          line3[0][0],
          line3[0][1],
          line3[1][0],
          line3[1][1],
          o
        )
      );
    }
    return ops;
  }
};

// packages/sloppy/src/fillers/zigzagFiller.ts
init_define_import_meta_env();

// packages/sloppy/src/geometry.ts
init_define_import_meta_env();
function lineLength(line3) {
  const p1 = line3[0];
  const p2 = line3[1];
  return Math.sqrt(Math.pow(p1[0] - p2[0], 2) + Math.pow(p1[1] - p2[1], 2));
}

// packages/sloppy/src/fillers/zigzagFiller.ts
var ZigZagFiller = class extends HachureFiller {
  fillPolygons(polygonList, o) {
    let gap = o.hachureGap;
    if (gap < 0) {
      gap = o.strokeWidth * 4;
    }
    gap = Math.max(gap, 0.1);
    const o2 = Object.assign({}, o, { hachureGap: gap });
    const lines = polygonHachureLines(polygonList, o2);
    const zigZagAngle = Math.PI / 180 * o.hachureAngle;
    const zigzagLines = [];
    const dgx = gap * 0.5 * Math.cos(zigZagAngle);
    const dgy = gap * 0.5 * Math.sin(zigZagAngle);
    for (const [p1, p2] of lines) {
      if (lineLength([p1, p2])) {
        zigzagLines.push(
          [[p1[0] - dgx, p1[1] + dgy], [...p2]],
          [[p1[0] + dgx, p1[1] - dgy], [...p2]]
        );
      }
    }
    const ops = this.renderLines(zigzagLines, o);
    return { type: "fillSketch", ops };
  }
};

// packages/sloppy/src/fillers/hatchFiller.ts
init_define_import_meta_env();
var HatchFiller = class extends HachureFiller {
  fillPolygons(polygonList, o) {
    const set = this._fillPolygons(polygonList, o);
    const o2 = Object.assign({}, o, { hachureAngle: o.hachureAngle + 90 });
    const set2 = this._fillPolygons(polygonList, o2);
    set.ops = set.ops.concat(set2.ops);
    return set;
  }
};

// packages/sloppy/src/fillers/dotFiller.ts
init_define_import_meta_env();
var DotFiller = class {
  helper;
  constructor(helper2) {
    this.helper = helper2;
  }
  fillPolygons(polygonList, o) {
    o = Object.assign({}, o, { hachureAngle: 0 });
    const lines = polygonHachureLines(polygonList, o);
    return this.dotsOnLines(lines, o);
  }
  dotsOnLines(lines, o) {
    const ops = [];
    let gap = o.hachureGap;
    if (gap < 0) {
      gap = o.strokeWidth * 4;
    }
    gap = Math.max(gap, 0.1);
    let fweight = o.fillWeight;
    if (fweight < 0) {
      fweight = o.strokeWidth / 2;
    }
    const ro = gap / 4;
    for (const line3 of lines) {
      const length = lineLength(line3);
      const dl = length / gap;
      const count = Math.ceil(dl) - 1;
      const offset = length - count * gap;
      const x = (line3[0][0] + line3[1][0]) / 2 - gap / 4;
      const minY = Math.min(line3[0][1], line3[1][1]);
      for (let i = 0; i < count; i++) {
        const y = minY + offset + i * gap;
        const cx = x - ro + Math.random() * 2 * ro;
        const cy = y - ro + Math.random() * 2 * ro;
        const el = this.helper.ellipse(cx, cy, fweight, fweight, o);
        ops.push(...el.ops);
      }
    }
    return { type: "fillSketch", ops };
  }
};

// packages/sloppy/src/fillers/dashedFiller.ts
init_define_import_meta_env();
var DashedFiller = class {
  helper;
  constructor(helper2) {
    this.helper = helper2;
  }
  fillPolygons(polygonList, o) {
    const lines = polygonHachureLines(polygonList, o);
    return { type: "fillSketch", ops: this.dashedLine(lines, o) };
  }
  dashedLine(lines, o) {
    const offset = o.dashOffset < 0 ? o.hachureGap < 0 ? o.strokeWidth * 4 : o.hachureGap : o.dashOffset;
    const gap = o.dashGap < 0 ? o.hachureGap < 0 ? o.strokeWidth * 4 : o.hachureGap : o.dashGap;
    const ops = [];
    lines.forEach((line3) => {
      const length = lineLength(line3);
      const count = Math.floor(length / (offset + gap));
      const startOffset = (length + gap - count * (offset + gap)) / 2;
      let p1 = line3[0];
      let p2 = line3[1];
      if (p1[0] > p2[0]) {
        p1 = line3[1];
        p2 = line3[0];
      }
      const alpha = Math.atan((p2[1] - p1[1]) / (p2[0] - p1[0]));
      for (let i = 0; i < count; i++) {
        const lstart = i * (offset + gap);
        const lend = lstart + offset;
        const start = [
          p1[0] + lstart * Math.cos(alpha) + startOffset * Math.cos(alpha),
          p1[1] + lstart * Math.sin(alpha) + startOffset * Math.sin(alpha)
        ];
        const end = [
          p1[0] + lend * Math.cos(alpha) + startOffset * Math.cos(alpha),
          p1[1] + lend * Math.sin(alpha) + startOffset * Math.sin(alpha)
        ];
        ops.push(
          ...this.helper.doubleLineOps(start[0], start[1], end[0], end[1], o)
        );
      }
    });
    return ops;
  }
};

// packages/sloppy/src/fillers/zigzagLineFiller.ts
init_define_import_meta_env();
var ZigZagLineFiller = class {
  helper;
  constructor(helper2) {
    this.helper = helper2;
  }
  fillPolygons(polygonList, o) {
    const gap = o.hachureGap < 0 ? o.strokeWidth * 4 : o.hachureGap;
    const zo = o.zigzagOffset < 0 ? gap : o.zigzagOffset;
    o = Object.assign({}, o, { hachureGap: gap + zo });
    const lines = polygonHachureLines(polygonList, o);
    return { type: "fillSketch", ops: this.zigzagLines(lines, zo, o) };
  }
  zigzagLines(lines, zo, o) {
    const ops = [];
    lines.forEach((line3) => {
      const length = lineLength(line3);
      const count = Math.round(length / (2 * zo));
      let p1 = line3[0];
      let p2 = line3[1];
      if (p1[0] > p2[0]) {
        p1 = line3[1];
        p2 = line3[0];
      }
      const alpha = Math.atan((p2[1] - p1[1]) / (p2[0] - p1[0]));
      for (let i = 0; i < count; i++) {
        const lstart = i * 2 * zo;
        const lend = (i + 1) * 2 * zo;
        const dz = Math.sqrt(2 * Math.pow(zo, 2));
        const start = [
          p1[0] + lstart * Math.cos(alpha),
          p1[1] + lstart * Math.sin(alpha)
        ];
        const end = [
          p1[0] + lend * Math.cos(alpha),
          p1[1] + lend * Math.sin(alpha)
        ];
        const middle = [
          start[0] + dz * Math.cos(alpha + Math.PI / 4),
          start[1] + dz * Math.sin(alpha + Math.PI / 4)
        ];
        ops.push(
          ...this.helper.doubleLineOps(
            start[0],
            start[1],
            middle[0],
            middle[1],
            o
          ),
          ...this.helper.doubleLineOps(middle[0], middle[1], end[0], end[1], o)
        );
      }
    });
    return ops;
  }
};

// packages/sloppy/src/fillers/filler.ts
var fillers = {};
function getFiller(o, helper2) {
  let fillerName = o.fillStyle || "hachure";
  if (!fillers[fillerName]) {
    switch (fillerName) {
      case "zigzag":
        if (!fillers[fillerName]) {
          fillers[fillerName] = new ZigZagFiller(helper2);
        }
        break;
      case "cross-hatch":
        if (!fillers[fillerName]) {
          fillers[fillerName] = new HatchFiller(helper2);
        }
        break;
      case "dots":
        if (!fillers[fillerName]) {
          fillers[fillerName] = new DotFiller(helper2);
        }
        break;
      case "dashed":
        if (!fillers[fillerName]) {
          fillers[fillerName] = new DashedFiller(helper2);
        }
        break;
      case "zigzag-line":
        if (!fillers[fillerName]) {
          fillers[fillerName] = new ZigZagLineFiller(helper2);
        }
        break;
      case "hachure":
      default:
        fillerName = "hachure";
        if (!fillers[fillerName]) {
          fillers[fillerName] = new HachureFiller(helper2);
        }
        break;
    }
  }
  return fillers[fillerName];
}

// packages/sloppy/src/pathData/index.ts
init_define_import_meta_env();

// packages/sloppy/src/pathData/parser.ts
init_define_import_meta_env();
var COMMAND = 0;
var NUMBER = 1;
var EOD = 2;
var PARAMS = {
  A: 7,
  a: 7,
  C: 6,
  c: 6,
  H: 1,
  h: 1,
  L: 2,
  l: 2,
  M: 2,
  m: 2,
  Q: 4,
  q: 4,
  S: 4,
  s: 4,
  T: 2,
  t: 2,
  V: 1,
  v: 1,
  Z: 0,
  z: 0
};
function tokenize(d) {
  const tokens = [];
  while (d !== "") {
    if (d.match(/^([ \t\r\n,]+)/)) {
      d = d.substr(RegExp.$1.length);
    } else if (d.match(/^([aAcChHlLmMqQsStTvVzZ])/)) {
      tokens[tokens.length] = { type: COMMAND, text: RegExp.$1 };
      d = d.substr(RegExp.$1.length);
    } else if (d.match(/^(([-+]?[0-9]+(\.[0-9]*)?|[-+]?\.[0-9]+)([eE][-+]?[0-9]+)?)/)) {
      tokens[tokens.length] = {
        type: NUMBER,
        text: `${parseFloat(RegExp.$1)}`
      };
      d = d.substr(RegExp.$1.length);
    } else {
      return [];
    }
  }
  tokens[tokens.length] = { type: EOD, text: "" };
  return tokens;
}
function isType(token, type) {
  return token.type === type;
}
function parsePath(d) {
  const segments = [];
  const tokens = tokenize(d);
  let mode = "BOD";
  let index = 0;
  let token = tokens[index];
  while (!isType(token, EOD)) {
    let paramsCount = 0;
    const params = [];
    if (mode === "BOD") {
      if (token.text === "M" || token.text === "m") {
        index++;
        paramsCount = PARAMS[token.text];
        mode = token.text;
      } else {
        return parsePath(`M0,0${d}`);
      }
    } else if (isType(token, NUMBER)) {
      paramsCount = PARAMS[mode];
    } else {
      index++;
      paramsCount = PARAMS[token.text];
      mode = token.text;
    }
    if (index + paramsCount < tokens.length) {
      for (let i = index; i < index + paramsCount; i++) {
        const numbeToken = tokens[i];
        if (isType(numbeToken, NUMBER)) {
          params[params.length] = +numbeToken.text;
        } else {
          throw new Error(`Param not a number: ${mode},${numbeToken.text}`);
        }
      }
      if (typeof PARAMS[mode] === "number") {
        const segment = { key: mode, data: params };
        segments.push(segment);
        index += paramsCount;
        token = tokens[index];
        if (mode === "M") {
          mode = "L";
        }
        if (mode === "m") {
          mode = "l";
        }
      } else {
        throw new Error(`Bad segment: ${mode}`);
      }
    } else {
      throw new Error("Path data ended short");
    }
  }
  return segments;
}

// packages/sloppy/src/pathData/absolutize.ts
init_define_import_meta_env();
function absolutize(segments) {
  let cx = 0;
  let cy = 0;
  let subx = 0;
  let suby = 0;
  const out = [];
  for (const { key, data } of segments) {
    switch (key) {
      case "M":
        out.push({ key: "M", data: [...data] });
        [cx, cy] = data;
        [subx, suby] = data;
        break;
      case "m":
        cx += data[0];
        cy += data[1];
        out.push({ key: "M", data: [cx, cy] });
        subx = cx;
        suby = cy;
        break;
      case "L":
        out.push({ key: "L", data: [...data] });
        [cx, cy] = data;
        break;
      case "l":
        cx += data[0];
        cy += data[1];
        out.push({ key: "L", data: [cx, cy] });
        break;
      case "C":
        out.push({ key: "C", data: [...data] });
        cx = data[4];
        cy = data[5];
        break;
      case "c": {
        const newdata = data.map((d, i) => i % 2 ? d + cy : d + cx);
        out.push({ key: "C", data: newdata });
        cx = newdata[4];
        cy = newdata[5];
        break;
      }
      case "Q":
        out.push({ key: "Q", data: [...data] });
        cx = data[2];
        cy = data[3];
        break;
      case "q": {
        const newdata = data.map((d, i) => i % 2 ? d + cy : d + cx);
        out.push({ key: "Q", data: newdata });
        cx = newdata[2];
        cy = newdata[3];
        break;
      }
      case "A":
        out.push({ key: "A", data: [...data] });
        cx = data[5];
        cy = data[6];
        break;
      case "a":
        cx += data[5];
        cy += data[6];
        out.push({
          key: "A",
          data: [data[0], data[1], data[2], data[3], data[4], cx, cy]
        });
        break;
      case "H":
        out.push({ key: "H", data: [...data] });
        cx = data[0];
        break;
      case "h":
        cx += data[0];
        out.push({ key: "H", data: [cx] });
        break;
      case "V":
        out.push({ key: "V", data: [...data] });
        cy = data[0];
        break;
      case "v":
        cy += data[0];
        out.push({ key: "V", data: [cy] });
        break;
      case "S":
        out.push({ key: "S", data: [...data] });
        cx = data[2];
        cy = data[3];
        break;
      case "s": {
        const newdata = data.map((d, i) => i % 2 ? d + cy : d + cx);
        out.push({ key: "S", data: newdata });
        cx = newdata[2];
        cy = newdata[3];
        break;
      }
      case "T":
        out.push({ key: "T", data: [...data] });
        cx = data[0];
        cy = data[1];
        break;
      case "t":
        cx += data[0];
        cy += data[1];
        out.push({ key: "T", data: [cx, cy] });
        break;
      case "Z":
      case "z":
        out.push({ key: "Z", data: [] });
        cx = subx;
        cy = suby;
        break;
    }
  }
  return out;
}

// packages/sloppy/src/pathData/normalize.ts
init_define_import_meta_env();
function normalize(segments) {
  const out = [];
  let lastType = "";
  let cx = 0;
  let cy = 0;
  let subx = 0;
  let suby = 0;
  let lcx = 0;
  let lcy = 0;
  for (const { key, data } of segments) {
    switch (key) {
      case "M":
        out.push({ key: "M", data: [...data] });
        [cx, cy] = data;
        [subx, suby] = data;
        break;
      case "C":
        out.push({ key: "C", data: [...data] });
        cx = data[4];
        cy = data[5];
        lcx = data[2];
        lcy = data[3];
        break;
      case "L":
        out.push({ key: "L", data: [...data] });
        [cx, cy] = data;
        break;
      case "H":
        cx = data[0];
        out.push({ key: "L", data: [cx, cy] });
        break;
      case "V":
        cy = data[0];
        out.push({ key: "L", data: [cx, cy] });
        break;
      case "S": {
        let cx1 = 0;
        let cy1 = 0;
        if (lastType === "C" || lastType === "S") {
          cx1 = cx + (cx - lcx);
          cy1 = cy + (cy - lcy);
        } else {
          cx1 = cx;
          cy1 = cy;
        }
        out.push({ key: "C", data: [cx1, cy1, ...data] });
        lcx = data[0];
        lcy = data[1];
        cx = data[2];
        cy = data[3];
        break;
      }
      case "T": {
        const [x, y] = data;
        let x1 = 0;
        let y1 = 0;
        if (lastType === "Q" || lastType === "T") {
          x1 = cx + (cx - lcx);
          y1 = cy + (cy - lcy);
        } else {
          x1 = cx;
          y1 = cy;
        }
        const cx1 = cx + 2 * (x1 - cx) / 3;
        const cy1 = cy + 2 * (y1 - cy) / 3;
        const cx2 = x + 2 * (x1 - x) / 3;
        const cy2 = y + 2 * (y1 - y) / 3;
        out.push({ key: "C", data: [cx1, cy1, cx2, cy2, x, y] });
        lcx = x1;
        lcy = y1;
        cx = x;
        cy = y;
        break;
      }
      case "Q": {
        const [x1, y1, x, y] = data;
        const cx1 = cx + 2 * (x1 - cx) / 3;
        const cy1 = cy + 2 * (y1 - cy) / 3;
        const cx2 = x + 2 * (x1 - x) / 3;
        const cy2 = y + 2 * (y1 - y) / 3;
        out.push({ key: "C", data: [cx1, cy1, cx2, cy2, x, y] });
        lcx = x1;
        lcy = y1;
        cx = x;
        cy = y;
        break;
      }
      case "A": {
        const r1 = Math.abs(data[0]);
        const r2 = Math.abs(data[1]);
        const angle2 = data[2];
        const largeArcFlag = data[3];
        const sweepFlag = data[4];
        const x = data[5];
        const y = data[6];
        if (r1 === 0 || r2 === 0) {
          out.push({ key: "C", data: [cx, cy, x, y, x, y] });
          cx = x;
          cy = y;
        } else if (cx !== x || cy !== y) {
          const curves = arcToCubicCurves(
            cx,
            cy,
            x,
            y,
            r1,
            r2,
            angle2,
            largeArcFlag,
            sweepFlag
          );
          curves.forEach((curve3) => {
            out.push({ key: "C", data: curve3 });
          });
          cx = x;
          cy = y;
        }
        break;
      }
      case "Z":
        out.push({ key: "Z", data: [] });
        cx = subx;
        cy = suby;
        break;
    }
    lastType = key;
  }
  return out;
}
function degToRad(degrees) {
  return Math.PI * degrees / 180;
}
function rotate(x, y, angleRad) {
  const X = x * Math.cos(angleRad) - y * Math.sin(angleRad);
  const Y = x * Math.sin(angleRad) + y * Math.cos(angleRad);
  return [X, Y];
}
function arcToCubicCurves(x1, y1, x2, y2, r1, r2, angle2, largeArcFlag, sweepFlag, recursive) {
  const angleRad = degToRad(angle2);
  let params = [];
  let f1 = 0;
  let f2 = 0;
  let cx = 0;
  let cy = 0;
  if (recursive) {
    [f1, f2, cx, cy] = recursive;
  } else {
    [x1, y1] = rotate(x1, y1, -angleRad);
    [x2, y2] = rotate(x2, y2, -angleRad);
    const x = (x1 - x2) / 2;
    const y = (y1 - y2) / 2;
    let h = x * x / (r1 * r1) + y * y / (r2 * r2);
    if (h > 1) {
      h = Math.sqrt(h);
      r1 = h * r1;
      r2 = h * r2;
    }
    const sign = largeArcFlag === sweepFlag ? -1 : 1;
    const r1Pow = r1 * r1;
    const r2Pow = r2 * r2;
    const left = r1Pow * r2Pow - r1Pow * y * y - r2Pow * x * x;
    const right = r1Pow * y * y + r2Pow * x * x;
    const k = sign * Math.sqrt(Math.abs(left / right));
    cx = k * r1 * y / r2 + (x1 + x2) / 2;
    cy = k * -r2 * x / r1 + (y1 + y2) / 2;
    f1 = Math.asin(parseFloat(((y1 - cy) / r2).toFixed(9)));
    f2 = Math.asin(parseFloat(((y2 - cy) / r2).toFixed(9)));
    if (x1 < cx) {
      f1 = Math.PI - f1;
    }
    if (x2 < cx) {
      f2 = Math.PI - f2;
    }
    if (f1 < 0) {
      f1 = Math.PI * 2 + f1;
    }
    if (f2 < 0) {
      f2 = Math.PI * 2 + f2;
    }
    if (sweepFlag && f1 > f2) {
      f1 = f1 - Math.PI * 2;
    }
    if (!sweepFlag && f2 > f1) {
      f2 = f2 - Math.PI * 2;
    }
  }
  let df = f2 - f1;
  if (Math.abs(df) > Math.PI * 120 / 180) {
    const f2old = f2;
    const x2old = x2;
    const y2old = y2;
    if (sweepFlag && f2 > f1) {
      f2 = f1 + Math.PI * 120 / 180 * 1;
    } else {
      f2 = f1 + Math.PI * 120 / 180 * -1;
    }
    x2 = cx + r1 * Math.cos(f2);
    y2 = cy + r2 * Math.sin(f2);
    params = arcToCubicCurves(
      x2,
      y2,
      x2old,
      y2old,
      r1,
      r2,
      angle2,
      0,
      sweepFlag,
      [f2, f2old, cx, cy]
    );
  }
  df = f2 - f1;
  const c1 = Math.cos(f1);
  const s1 = Math.sin(f1);
  const c2 = Math.cos(f2);
  const s2 = Math.sin(f2);
  const t = Math.tan(df / 4);
  const hx = 4 / 3 * r1 * t;
  const hy = 4 / 3 * r2 * t;
  const m1 = [x1, y1];
  const m2 = [x1 + hx * s1, y1 - hy * c1];
  const m3 = [x2 + hx * s2, y2 - hy * c2];
  const m4 = [x2, y2];
  m2[0] = 2 * m1[0] - m2[0];
  m2[1] = 2 * m1[1] - m2[1];
  if (recursive) {
    return [m2, m3, m4].concat(params);
  }
  params = [m2, m3, m4].concat(params);
  const curves = [];
  for (let i = 0; i < params.length; i += 3) {
    const r12 = rotate(params[i][0], params[i][1], angleRad);
    const r22 = rotate(params[i + 1][0], params[i + 1][1], angleRad);
    const r3 = rotate(params[i + 2][0], params[i + 2][1], angleRad);
    curves.push([r12[0], r12[1], r22[0], r22[1], r3[0], r3[1]]);
  }
  return curves;
}

// packages/sloppy/src/renderer.ts
var helper = {
  randOffset,
  randOffsetWithRange,
  ellipse: ellipse2,
  doubleLineOps: doubleLineFillOps
};
function line2(x1, y1, x2, y2, o) {
  return { type: "path", ops: _doubleLine(x1, y1, x2, y2, o) };
}
function linearPath(points, close, o) {
  const len = (points || []).length;
  if (len > 2) {
    const ops = [];
    for (let i = 0; i < len - 1; i++) {
      ops.push(
        ..._doubleLine(
          points[i][0],
          points[i][1],
          points[i + 1][0],
          points[i + 1][1],
          o
        )
      );
    }
    if (close) {
      ops.push(
        ..._doubleLine(
          points[len - 1][0],
          points[len - 1][1],
          points[0][0],
          points[0][1],
          o
        )
      );
    }
    return { type: "path", ops };
  } else if (len === 2) {
    return line2(points[0][0], points[0][1], points[1][0], points[1][1], o);
  }
  return { type: "path", ops: [] };
}
function polygon(points, o) {
  return linearPath(points, true, o);
}
function rectangle2(x, y, width, height, o) {
  const points = [
    [x, y],
    [x + width, y],
    [x + width, y + height],
    [x, y + height]
  ];
  return polygon(points, o);
}
function curve2(points, o) {
  let o1 = _curveWithOffset(points, 1 * (1 + o.roughness * 0.2), o);
  if (!o.disableMultiStroke) {
    const o2 = _curveWithOffset(
      points,
      1.5 * (1 + o.roughness * 0.22),
      cloneOptionsAlterSeed(o)
    );
    o1 = o1.concat(o2);
  }
  return { type: "path", ops: o1 };
}
function ellipse2(x, y, width, height, o) {
  const params = generateEllipseParams(width, height, o);
  return ellipseWithParams(x, y, o, params).opset;
}
function generateEllipseParams(width, height, o) {
  const psq = Math.sqrt(
    Math.PI * 2 * Math.sqrt((Math.pow(width / 2, 2) + Math.pow(height / 2, 2)) / 2)
  );
  const stepCount = Math.ceil(
    Math.max(o.curveStepCount, o.curveStepCount / Math.sqrt(200) * psq)
  );
  const increment = Math.PI * 2 / stepCount;
  let rx = Math.abs(width / 2);
  let ry = Math.abs(height / 2);
  const curveFitRandomness = 1 - o.curveFitting;
  rx += _offsetOpt(rx * curveFitRandomness, o);
  ry += _offsetOpt(ry * curveFitRandomness, o);
  return { increment, rx, ry };
}
function ellipseWithParams(x, y, o, ellipseParams) {
  const [ap1, cp1] = _computeEllipsePoints(
    ellipseParams.increment,
    x,
    y,
    ellipseParams.rx,
    ellipseParams.ry,
    1,
    ellipseParams.increment * _offset(0.1, _offset(0.4, 1, o), o),
    o
  );
  let o1 = _curve(ap1, null, o);
  if (!o.disableMultiStroke && o.roughness !== 0) {
    const [ap2] = _computeEllipsePoints(
      ellipseParams.increment,
      x,
      y,
      ellipseParams.rx,
      ellipseParams.ry,
      1.5,
      0,
      o
    );
    const o2 = _curve(ap2, null, o);
    o1 = o1.concat(o2);
  }
  return {
    estimatedPoints: cp1,
    opset: { type: "path", ops: o1 }
  };
}
var ARC_STREAM = { stroke: 0, overlayStroke: 1, edges: 2, fill: 3 };
function ellipseArc(x, y, width, height, start, sweep, o) {
  [start, sweep] = normalizeArc(start, sweep);
  const stroke = withStream(o, ARC_STREAM.stroke);
  const ellipseParams = generateEllipseParams(width, height, stroke);
  const { rx, ry } = ellipseParams;
  const { ops, points } = _ellipseArc(
    x,
    y,
    ellipseParams,
    start,
    sweep,
    1,
    stroke
  );
  if (!o.disableMultiStroke && o.roughness !== 0) {
    const overlay = withStream(o, ARC_STREAM.overlayStroke);
    ops.push(
      ..._ellipseArc(x, y, ellipseParams, start, sweep, 1.5, overlay).ops
    );
  }
  const edges = withStream(o, ARC_STREAM.edges);
  edges.disableMultiStroke = o.disableMultiStroke || o.roughness === 0;
  const end = start + sweep;
  ops.push(
    ..._doubleLine(
      x,
      y,
      x + rx * Math.cos(start),
      y + ry * Math.sin(start),
      edges
    ),
    ..._doubleLine(x + rx * Math.cos(end), y + ry * Math.sin(end), x, y, edges)
  );
  return {
    estimatedPoints: points,
    opset: { type: "path", ops },
    ellipseParams
  };
}
function ellipseArcFill(x, y, start, sweep, arc, o) {
  const fill = withStream(o, ARC_STREAM.fill);
  if (o.fillStyle === "solid") {
    [start, sweep] = normalizeArc(start, sweep);
    const { ops } = _ellipseArc(x, y, arc.ellipseParams, start, sweep, 1, fill);
    return { type: "fillPath", ops: [...ops, { op: "lineTo", data: [x, y] }] };
  }
  return patternFillPolygons([[...arc.estimatedPoints, [x, y]]], fill);
}
function normalizeArc(start, sweep) {
  if (sweep < 0) {
    start += sweep;
    sweep = -sweep;
  }
  return [start, Math.min(sweep, Math.PI * 2)];
}
function withStream(o, stream) {
  let seed = o.seed;
  if (seed) {
    seed = Math.imul(seed ^ Math.imul(stream + 1, 2654435761), 2246822507);
    seed = (seed ^ seed >>> 15) >>> 1 | 1;
  }
  return { ...o, seed, randomizer: new Random(seed || 0) };
}
function _ellipseArc(cx, cy, { rx, ry, increment }, start, sweep, offset, o) {
  const step = o.roughness === 0 ? increment / 4 : increment;
  let steps = Math.floor(sweep / step);
  let rest = sweep / step - steps;
  if (rest < 1e-9 && steps > 0) {
    steps -= 1;
    rest = 1;
  }
  const point = (index, [dx, dy] = [0, 0]) => [
    dx + cx + rx * Math.cos(start + index * step),
    dy + cy + ry * Math.sin(start + index * step)
  ];
  const roughen = () => [_offsetOpt(offset, o), _offsetOpt(offset, o)];
  const points = [
    point(-1, roughen()),
    point(0, o.preserveVertices ? void 0 : roughen())
  ];
  for (let i = 1; i <= steps; i++) {
    const [dx, dy] = roughen();
    const settled = Math.min(1, sweep / step - i);
    points.push(point(i, [dx * settled, dy * settled]));
  }
  points.push(point(steps + 1), point(steps + 2));
  const ops = _curve(points, null, o);
  const [fromX, fromY] = points[steps + 1];
  const last = ops[ops.length - 1].data;
  const mix = (a2, b2) => a2 + (b2 - a2) * rest;
  const cut = [0, 1].map((axis) => {
    const from = axis === 0 ? fromX : fromY;
    const [handle1, handle2, to] = [last[axis], last[axis + 2], last[axis + 4]];
    const a2 = mix(from, handle1);
    const b2 = mix(handle1, handle2);
    const c = mix(handle2, to);
    return [a2, mix(a2, b2), mix(mix(a2, b2), mix(b2, c))];
  });
  const end = [
    cx + rx * Math.cos(start + sweep),
    cy + ry * Math.sin(start + sweep)
  ];
  ops[ops.length - 1] = {
    op: "bcurveTo",
    data: [
      cut[0][0],
      cut[1][0],
      cut[0][1] + end[0] - cut[0][2],
      cut[1][1] + end[1] - cut[1][2],
      end[0],
      end[1]
    ]
  };
  return { ops, points: [...points.slice(1, steps + 2), end] };
}
function svgPath(path2, o) {
  const segments = normalize(absolutize(parsePath(path2)));
  const ops = [];
  let first = [0, 0];
  let current = [0, 0];
  for (const { key, data } of segments) {
    switch (key) {
      case "M": {
        current = [data[0], data[1]];
        first = [data[0], data[1]];
        break;
      }
      case "L":
        ops.push(..._doubleLine(current[0], current[1], data[0], data[1], o));
        current = [data[0], data[1]];
        break;
      case "C": {
        const [x1, y1, x2, y2, x, y] = data;
        ops.push(..._bezierTo(x1, y1, x2, y2, x, y, current, o));
        current = [x, y];
        break;
      }
      case "Z":
        ops.push(..._doubleLine(current[0], current[1], first[0], first[1], o));
        current = [first[0], first[1]];
        break;
    }
  }
  return { type: "path", ops };
}
function solidFillPolygon(polygonList, o) {
  const ops = [];
  for (const points of polygonList) {
    if (points.length) {
      const offset = o.maxRandomnessOffset || 0;
      const len = points.length;
      if (len > 2) {
        ops.push({
          op: "move",
          data: [
            points[0][0] + _offsetOpt(offset, o),
            points[0][1] + _offsetOpt(offset, o)
          ]
        });
        for (let i = 1; i < len; i++) {
          ops.push({
            op: "lineTo",
            data: [
              points[i][0] + _offsetOpt(offset, o),
              points[i][1] + _offsetOpt(offset, o)
            ]
          });
        }
      }
    }
  }
  return { type: "fillPath", ops };
}
function patternFillPolygons(polygonList, o) {
  return getFiller(o, helper).fillPolygons(polygonList, o);
}
function randOffset(x, o) {
  return _offsetOpt(x, o);
}
function randOffsetWithRange(min, max, o) {
  return _offset(min, max, o);
}
function doubleLineFillOps(x1, y1, x2, y2, o) {
  return _doubleLine(x1, y1, x2, y2, o, true);
}
function cloneOptionsAlterSeed(ops) {
  const result = { ...ops };
  result.randomizer = void 0;
  if (ops.seed) {
    result.seed = ops.seed + 1;
  }
  return result;
}
function random2(ops) {
  if (!ops.randomizer) {
    ops.randomizer = new Random(ops.seed || 0);
  }
  return ops.randomizer.next();
}
function _offset(min, max, ops, roughnessGain = 1) {
  return ops.roughness * roughnessGain * (random2(ops) * (max - min) + min);
}
function _offsetOpt(x, ops, roughnessGain = 1) {
  return _offset(-x, x, ops, roughnessGain);
}
function _doubleLine(x1, y1, x2, y2, o, filling = false) {
  const singleStroke = filling ? o.disableMultiStrokeFill : o.disableMultiStroke;
  const o1 = _line(x1, y1, x2, y2, o, true, false);
  if (singleStroke) {
    return o1;
  }
  const o2 = _line(x1, y1, x2, y2, o, true, true);
  return o1.concat(o2);
}
function _line(x1, y1, x2, y2, o, move, overlay) {
  const lengthSq = Math.pow(x1 - x2, 2) + Math.pow(y1 - y2, 2);
  const length = Math.sqrt(lengthSq);
  let roughnessGain = 1;
  if (length < 200) {
    roughnessGain = 1;
  } else if (length > 500) {
    roughnessGain = 0.4;
  } else {
    roughnessGain = -16668e-7 * length + 1.233334;
  }
  let offset = o.maxRandomnessOffset || 0;
  if (offset * offset * 100 > lengthSq) {
    offset = length / 10;
  }
  const halfOffset = offset / 2;
  const divergePoint = 0.2 + random2(o) * 0.2;
  let midDispX = o.bowing * o.maxRandomnessOffset * (y2 - y1) / 200;
  let midDispY = o.bowing * o.maxRandomnessOffset * (x1 - x2) / 200;
  midDispX = _offsetOpt(midDispX, o, roughnessGain);
  midDispY = _offsetOpt(midDispY, o, roughnessGain);
  const ops = [];
  const randomHalf = () => _offsetOpt(halfOffset, o, roughnessGain);
  const randomFull = () => _offsetOpt(offset, o, roughnessGain);
  const preserveVertices = o.preserveVertices;
  if (move) {
    if (overlay) {
      ops.push({
        op: "move",
        data: [
          x1 + (preserveVertices ? 0 : randomHalf()),
          y1 + (preserveVertices ? 0 : randomHalf())
        ]
      });
    } else {
      ops.push({
        op: "move",
        data: [
          x1 + (preserveVertices ? 0 : _offsetOpt(offset, o, roughnessGain)),
          y1 + (preserveVertices ? 0 : _offsetOpt(offset, o, roughnessGain))
        ]
      });
    }
  }
  if (overlay) {
    ops.push({
      op: "bcurveTo",
      data: [
        midDispX + x1 + (x2 - x1) * divergePoint + randomHalf(),
        midDispY + y1 + (y2 - y1) * divergePoint + randomHalf(),
        midDispX + x1 + 2 * (x2 - x1) * divergePoint + randomHalf(),
        midDispY + y1 + 2 * (y2 - y1) * divergePoint + randomHalf(),
        x2 + (preserveVertices ? 0 : randomHalf()),
        y2 + (preserveVertices ? 0 : randomHalf())
      ]
    });
  } else {
    ops.push({
      op: "bcurveTo",
      data: [
        midDispX + x1 + (x2 - x1) * divergePoint + randomFull(),
        midDispY + y1 + (y2 - y1) * divergePoint + randomFull(),
        midDispX + x1 + 2 * (x2 - x1) * divergePoint + randomFull(),
        midDispY + y1 + 2 * (y2 - y1) * divergePoint + randomFull(),
        x2 + (preserveVertices ? 0 : randomFull()),
        y2 + (preserveVertices ? 0 : randomFull())
      ]
    });
  }
  return ops;
}
function _curveWithOffset(points, offset, o) {
  const ps = [];
  ps.push([
    points[0][0] + _offsetOpt(offset, o),
    points[0][1] + _offsetOpt(offset, o)
  ]);
  ps.push([
    points[0][0] + _offsetOpt(offset, o),
    points[0][1] + _offsetOpt(offset, o)
  ]);
  for (let i = 1; i < points.length; i++) {
    ps.push([
      points[i][0] + _offsetOpt(offset, o),
      points[i][1] + _offsetOpt(offset, o)
    ]);
    if (i === points.length - 1) {
      ps.push([
        points[i][0] + _offsetOpt(offset, o),
        points[i][1] + _offsetOpt(offset, o)
      ]);
    }
  }
  return _curve(ps, null, o);
}
function _curve(points, closePoint, o) {
  const len = points.length;
  const ops = [];
  if (len > 3) {
    const b2 = [];
    const s = 1 - o.curveTightness;
    ops.push({ op: "move", data: [points[1][0], points[1][1]] });
    for (let i = 1; i + 2 < len; i++) {
      const cachedVertArray = points[i];
      b2[0] = [cachedVertArray[0], cachedVertArray[1]];
      b2[1] = [
        cachedVertArray[0] + (s * points[i + 1][0] - s * points[i - 1][0]) / 6,
        cachedVertArray[1] + (s * points[i + 1][1] - s * points[i - 1][1]) / 6
      ];
      b2[2] = [
        points[i + 1][0] + (s * points[i][0] - s * points[i + 2][0]) / 6,
        points[i + 1][1] + (s * points[i][1] - s * points[i + 2][1]) / 6
      ];
      b2[3] = [points[i + 1][0], points[i + 1][1]];
      ops.push({
        op: "bcurveTo",
        data: [b2[1][0], b2[1][1], b2[2][0], b2[2][1], b2[3][0], b2[3][1]]
      });
    }
    if (closePoint && closePoint.length === 2) {
      const ro = o.maxRandomnessOffset;
      ops.push({
        op: "lineTo",
        data: [
          closePoint[0] + _offsetOpt(ro, o),
          closePoint[1] + _offsetOpt(ro, o)
        ]
      });
    }
  } else if (len === 3) {
    ops.push({ op: "move", data: [points[1][0], points[1][1]] });
    ops.push({
      op: "bcurveTo",
      data: [
        points[1][0],
        points[1][1],
        points[2][0],
        points[2][1],
        points[2][0],
        points[2][1]
      ]
    });
  } else if (len === 2) {
    ops.push(
      ..._doubleLine(points[0][0], points[0][1], points[1][0], points[1][1], o)
    );
  }
  return ops;
}
function _computeEllipsePoints(increment, cx, cy, rx, ry, offset, overlap, o) {
  const coreOnly = o.roughness === 0;
  const corePoints = [];
  const allPoints = [];
  if (coreOnly) {
    increment = increment / 4;
    allPoints.push([
      cx + rx * Math.cos(-increment),
      cy + ry * Math.sin(-increment)
    ]);
    for (let angle2 = 0; angle2 <= Math.PI * 2; angle2 = angle2 + increment) {
      const p = [cx + rx * Math.cos(angle2), cy + ry * Math.sin(angle2)];
      corePoints.push(p);
      allPoints.push(p);
    }
    allPoints.push([cx + rx * Math.cos(0), cy + ry * Math.sin(0)]);
    allPoints.push([
      cx + rx * Math.cos(increment),
      cy + ry * Math.sin(increment)
    ]);
  } else {
    const radOffset = _offsetOpt(0.5, o) - Math.PI / 2;
    allPoints.push([
      _offsetOpt(offset, o) + cx + 0.9 * rx * Math.cos(radOffset - increment),
      _offsetOpt(offset, o) + cy + 0.9 * ry * Math.sin(radOffset - increment)
    ]);
    const endAngle = Math.PI * 2 + radOffset - 0.01;
    for (let angle2 = radOffset; angle2 < endAngle; angle2 = angle2 + increment) {
      const p = [
        _offsetOpt(offset, o) + cx + rx * Math.cos(angle2),
        _offsetOpt(offset, o) + cy + ry * Math.sin(angle2)
      ];
      corePoints.push(p);
      allPoints.push(p);
    }
    allPoints.push([
      _offsetOpt(offset, o) + cx + rx * Math.cos(radOffset + Math.PI * 2 + overlap * 0.5),
      _offsetOpt(offset, o) + cy + ry * Math.sin(radOffset + Math.PI * 2 + overlap * 0.5)
    ]);
    allPoints.push([
      _offsetOpt(offset, o) + cx + 0.98 * rx * Math.cos(radOffset + overlap),
      _offsetOpt(offset, o) + cy + 0.98 * ry * Math.sin(radOffset + overlap)
    ]);
    allPoints.push([
      _offsetOpt(offset, o) + cx + 0.9 * rx * Math.cos(radOffset + overlap * 0.5),
      _offsetOpt(offset, o) + cy + 0.9 * ry * Math.sin(radOffset + overlap * 0.5)
    ]);
  }
  return [allPoints, corePoints];
}
function _bezierTo(x1, y1, x2, y2, x, y, current, o) {
  const ops = [];
  const ros = [o.maxRandomnessOffset || 1, (o.maxRandomnessOffset || 1) + 0.3];
  let f = [0, 0];
  const iterations = o.disableMultiStroke ? 1 : 2;
  const preserveVertices = o.preserveVertices;
  for (let i = 0; i < iterations; i++) {
    if (i === 0) {
      ops.push({ op: "move", data: [current[0], current[1]] });
    } else {
      ops.push({
        op: "move",
        data: [
          current[0] + (preserveVertices ? 0 : _offsetOpt(ros[0], o)),
          current[1] + (preserveVertices ? 0 : _offsetOpt(ros[0], o))
        ]
      });
    }
    f = preserveVertices ? [x, y] : [x + _offsetOpt(ros[i], o), y + _offsetOpt(ros[i], o)];
    ops.push({
      op: "bcurveTo",
      data: [
        x1 + _offsetOpt(ros[i], o),
        y1 + _offsetOpt(ros[i], o),
        x2 + _offsetOpt(ros[i], o),
        y2 + _offsetOpt(ros[i], o),
        f[0],
        f[1]
      ]
    });
  }
  return ops;
}

// packages/sloppy/src/pointsOnPath.ts
init_define_import_meta_env();
function pointsOnPath(path2, tolerance, distance3) {
  const segments = parsePath(path2);
  const normalized = normalize(absolutize(segments));
  const sets = [];
  let currentPoints = [];
  let start = [0, 0];
  let pendingCurve = [];
  const appendPendingCurve = () => {
    if (pendingCurve.length >= 4) {
      currentPoints.push(...pointsOnBezierCurves(pendingCurve, tolerance));
    }
    pendingCurve = [];
  };
  const appendPendingPoints = () => {
    appendPendingCurve();
    if (currentPoints.length) {
      sets.push(currentPoints);
      currentPoints = [];
    }
  };
  for (const { key, data } of normalized) {
    switch (key) {
      case "M":
        appendPendingPoints();
        start = [data[0], data[1]];
        currentPoints.push(start);
        break;
      case "L":
        appendPendingCurve();
        currentPoints.push([data[0], data[1]]);
        break;
      case "C":
        if (!pendingCurve.length) {
          const lastPoint = currentPoints.length ? currentPoints[currentPoints.length - 1] : start;
          pendingCurve.push([lastPoint[0], lastPoint[1]]);
        }
        pendingCurve.push([data[0], data[1]]);
        pendingCurve.push([data[2], data[3]]);
        pendingCurve.push([data[4], data[5]]);
        break;
      case "Z":
        appendPendingCurve();
        currentPoints.push([start[0], start[1]]);
        break;
    }
  }
  appendPendingPoints();
  if (!distance3) {
    return sets;
  }
  const out = [];
  for (const set of sets) {
    const simplifiedSet = simplify(set, distance3);
    if (simplifiedSet.length) {
      out.push(simplifiedSet);
    }
  }
  return out;
}

// packages/sloppy/src/generator.ts
var NOS = "none";
var RoughGenerator = class {
  config;
  defaultOptions = {
    maxRandomnessOffset: 2,
    roughness: 1,
    bowing: 1,
    stroke: "#000",
    strokeWidth: 1,
    curveTightness: 0,
    curveFitting: 0.95,
    curveStepCount: 9,
    fillStyle: "hachure",
    fillWeight: -1,
    hachureAngle: -41,
    hachureGap: -1,
    dashOffset: -1,
    dashGap: -1,
    zigzagOffset: -1,
    seed: 0,
    disableMultiStroke: false,
    disableMultiStrokeFill: false,
    preserveVertices: false,
    fillShapeRoughnessGain: 0.8
  };
  constructor(config) {
    this.config = config || {};
    if (this.config.options) {
      this.defaultOptions = this._o(this.config.options);
    }
  }
  static newSeed() {
    return randomSeed();
  }
  _o(options) {
    return options ? Object.assign({}, this.defaultOptions, options) : this.defaultOptions;
  }
  _d(shape, sets, options) {
    return { shape, sets: sets || [], options: options || this.defaultOptions };
  }
  line(x1, y1, x2, y2, options) {
    const o = this._o(options);
    return this._d("line", [line2(x1, y1, x2, y2, o)], o);
  }
  rectangle(x, y, width, height, options) {
    const o = this._o(options);
    const paths = [];
    const outline = rectangle2(x, y, width, height, o);
    if (o.fill) {
      const points = [
        [x, y],
        [x + width, y],
        [x + width, y + height],
        [x, y + height]
      ];
      if (o.fillStyle === "solid") {
        paths.push(solidFillPolygon([points], o));
      } else {
        paths.push(patternFillPolygons([points], o));
      }
    }
    if (o.stroke !== NOS) {
      paths.push(outline);
    }
    return this._d("rectangle", paths, o);
  }
  ellipse(x, y, width, height, options) {
    const o = this._o(options);
    const paths = [];
    const ellipseParams = generateEllipseParams(width, height, o);
    const ellipseResponse = ellipseWithParams(x, y, o, ellipseParams);
    if (o.fill) {
      if (o.fillStyle === "solid") {
        const shape = ellipseWithParams(x, y, o, ellipseParams).opset;
        shape.type = "fillPath";
        paths.push(shape);
      } else {
        paths.push(patternFillPolygons([ellipseResponse.estimatedPoints], o));
      }
    }
    if (o.stroke !== NOS) {
      paths.push(ellipseResponse.opset);
    }
    return this._d("ellipse", paths, o);
  }
  circle(x, y, diameter, options) {
    const ret = this.ellipse(x, y, diameter, diameter, options);
    ret.shape = "circle";
    return ret;
  }
  linearPath(points, options) {
    const o = this._o(options);
    return this._d("linearPath", [linearPath(points, false, o)], o);
  }
  /**
   * A wedge of an ellipse centred at `x`, `y`: the arc starting at `start`
   * and running over `sweep` (radians, clockwise on screen, 0 = 3 o'clock;
   * the ellipse's parametric angles), closed through the centre.
   */
  ellipseArc(x, y, width, height, start, sweep, options) {
    const o = this._o(options);
    const paths = [];
    const arc = ellipseArc(x, y, width, height, start, sweep, o);
    if (o.fill) {
      paths.push(ellipseArcFill(x, y, start, sweep, arc, o));
    }
    if (o.stroke !== NOS) {
      paths.push(arc.opset);
    }
    return this._d("ellipseArc", paths, o);
  }
  curve(points, options) {
    const o = this._o(options);
    const paths = [];
    const outline = curve2(points, o);
    if (o.fill && o.fill !== NOS && points.length >= 3) {
      if (o.fillStyle === "solid") {
        const fillShape = curve2(points, {
          ...o,
          disableMultiStroke: true,
          roughness: o.roughness ? o.roughness + o.fillShapeRoughnessGain : 0
        });
        paths.push({
          type: "fillPath",
          ops: this._mergedShape(fillShape.ops)
        });
      } else {
        const bcurve = curveToBezier(points);
        const polyPoints = pointsOnBezierCurves(
          bcurve,
          10,
          (1 + o.roughness) / 2
        );
        paths.push(patternFillPolygons([polyPoints], o));
      }
    }
    if (o.stroke !== NOS) {
      paths.push(outline);
    }
    return this._d("curve", paths, o);
  }
  polygon(points, options) {
    const o = this._o(options);
    const paths = [];
    const outline = linearPath(points, true, o);
    if (o.fill) {
      if (o.fillStyle === "solid") {
        paths.push(solidFillPolygon([points], o));
      } else {
        paths.push(
          patternFillPolygons([points.map(([x, y]) => [x, y])], o)
        );
      }
    }
    if (o.stroke !== NOS) {
      paths.push(outline);
    }
    return this._d("polygon", paths, o);
  }
  path(d, options) {
    const o = this._o(options);
    const paths = [];
    if (!d) {
      return this._d("path", paths, o);
    }
    d = (d || "").replace(/\n/g, " ").replace(/(-\s)/g, "-").replace("/(ss)/g", " ");
    const hasFill = o.fill && o.fill !== "transparent" && o.fill !== NOS;
    const hasStroke = o.stroke !== NOS;
    const simplified = !!(o.simplification && o.simplification < 1);
    const distance3 = simplified ? 4 - 4 * (o.simplification || 1) : (1 + o.roughness) / 2;
    const sets = pointsOnPath(d, 1, distance3);
    const shape = svgPath(d, o);
    if (hasFill) {
      if (o.fillStyle === "solid") {
        if (sets.length === 1) {
          const fillShape = svgPath(d, {
            ...o,
            disableMultiStroke: true,
            roughness: o.roughness ? o.roughness + o.fillShapeRoughnessGain : 0
          });
          paths.push({
            type: "fillPath",
            ops: this._mergedShape(fillShape.ops)
          });
        } else {
          paths.push(solidFillPolygon(sets, o));
        }
      } else {
        paths.push(patternFillPolygons(sets, o));
      }
    }
    if (hasStroke) {
      if (simplified) {
        sets.forEach((set) => {
          paths.push(linearPath(set, false, o));
        });
      } else {
        paths.push(shape);
      }
    }
    return this._d("path", paths, o);
  }
  opsToPath(drawing, fixedDecimals) {
    let path2 = "";
    for (const item of drawing.ops) {
      const data = typeof fixedDecimals === "number" && fixedDecimals >= 0 ? item.data.map((d) => +d.toFixed(fixedDecimals)) : item.data;
      switch (item.op) {
        case "move":
          path2 += `M${data[0]} ${data[1]} `;
          break;
        case "bcurveTo":
          path2 += `C${data[0]} ${data[1]}, ${data[2]} ${data[3]}, ${data[4]} ${data[5]} `;
          break;
        case "lineTo":
          path2 += `L${data[0]} ${data[1]} `;
          break;
      }
    }
    return path2.trim();
  }
  toPaths(drawable) {
    const sets = drawable.sets || [];
    const o = drawable.options || this.defaultOptions;
    const paths = [];
    for (const drawing of sets) {
      let path2 = null;
      switch (drawing.type) {
        case "path":
          path2 = {
            d: this.opsToPath(drawing),
            stroke: o.stroke,
            strokeWidth: o.strokeWidth,
            fill: NOS
          };
          break;
        case "fillPath":
          path2 = {
            d: this.opsToPath(drawing),
            stroke: NOS,
            strokeWidth: 0,
            fill: o.fill || NOS
          };
          break;
        case "fillSketch":
          path2 = this.fillSketch(drawing, o);
          break;
      }
      if (path2) {
        paths.push(path2);
      }
    }
    return paths;
  }
  fillSketch(drawing, o) {
    let fweight = o.fillWeight;
    if (fweight < 0) {
      fweight = o.strokeWidth / 2;
    }
    return {
      d: this.opsToPath(drawing),
      stroke: o.fill || NOS,
      strokeWidth: fweight,
      fill: NOS
    };
  }
  _mergedShape(input) {
    return input.filter((d, i) => {
      if (i === 0) {
        return true;
      }
      if (d.op === "move") {
        return false;
      }
      return true;
    });
  }
};

// packages/sloppy/src/canvas.ts
var RoughCanvas = class {
  gen;
  canvas;
  ctx;
  constructor(canvas, config) {
    this.canvas = canvas;
    this.ctx = this.canvas.getContext("2d");
    this.gen = new RoughGenerator(config);
  }
  draw(drawable) {
    const sets = drawable.sets || [];
    const o = drawable.options || this.getDefaultOptions();
    const ctx = this.ctx;
    const precision = drawable.options.fixedDecimalPlaceDigits;
    for (const drawing of sets) {
      switch (drawing.type) {
        case "path":
          ctx.save();
          ctx.strokeStyle = o.stroke === "none" ? "transparent" : o.stroke;
          ctx.lineWidth = o.strokeWidth;
          if (o.strokeLineDash) {
            ctx.setLineDash(o.strokeLineDash);
          }
          if (o.strokeLineDashOffset) {
            ctx.lineDashOffset = o.strokeLineDashOffset;
          }
          this._drawToContext(ctx, drawing, precision);
          ctx.restore();
          break;
        case "fillPath": {
          ctx.save();
          ctx.fillStyle = o.fill || "";
          const fillRule = drawable.shape === "curve" || drawable.shape === "polygon" || drawable.shape === "path" ? "evenodd" : "nonzero";
          this._drawToContext(ctx, drawing, precision, fillRule);
          ctx.restore();
          break;
        }
        case "fillSketch":
          this.fillSketch(ctx, drawing, o);
          break;
      }
    }
  }
  fillSketch(ctx, drawing, o) {
    let fweight = o.fillWeight;
    if (fweight < 0) {
      fweight = o.strokeWidth / 2;
    }
    ctx.save();
    if (o.fillLineDash) {
      ctx.setLineDash(o.fillLineDash);
    }
    if (o.fillLineDashOffset) {
      ctx.lineDashOffset = o.fillLineDashOffset;
    }
    ctx.strokeStyle = o.fill || "";
    ctx.lineWidth = fweight;
    this._drawToContext(ctx, drawing, o.fixedDecimalPlaceDigits);
    ctx.restore();
  }
  _drawToContext(ctx, drawing, fixedDecimals, rule = "nonzero") {
    ctx.beginPath();
    for (const item of drawing.ops) {
      const data = typeof fixedDecimals === "number" && fixedDecimals >= 0 ? item.data.map((d) => +d.toFixed(fixedDecimals)) : item.data;
      switch (item.op) {
        case "move":
          ctx.moveTo(data[0], data[1]);
          break;
        case "bcurveTo":
          ctx.bezierCurveTo(
            data[0],
            data[1],
            data[2],
            data[3],
            data[4],
            data[5]
          );
          break;
        case "lineTo":
          ctx.lineTo(data[0], data[1]);
          break;
      }
    }
    if (drawing.type === "fillPath") {
      ctx.fill(rule);
    } else {
      ctx.stroke();
    }
  }
  get generator() {
    return this.gen;
  }
  getDefaultOptions() {
    return this.gen.defaultOptions;
  }
  line(x1, y1, x2, y2, options) {
    const d = this.gen.line(x1, y1, x2, y2, options);
    this.draw(d);
    return d;
  }
  rectangle(x, y, width, height, options) {
    const d = this.gen.rectangle(x, y, width, height, options);
    this.draw(d);
    return d;
  }
  ellipse(x, y, width, height, options) {
    const d = this.gen.ellipse(x, y, width, height, options);
    this.draw(d);
    return d;
  }
  circle(x, y, diameter, options) {
    const d = this.gen.circle(x, y, diameter, options);
    this.draw(d);
    return d;
  }
  linearPath(points, options) {
    const d = this.gen.linearPath(points, options);
    this.draw(d);
    return d;
  }
  polygon(points, options) {
    const d = this.gen.polygon(points, options);
    this.draw(d);
    return d;
  }
  ellipseArc(x, y, width, height, start, sweep, options) {
    const d = this.gen.ellipseArc(x, y, width, height, start, sweep, options);
    this.draw(d);
    return d;
  }
  curve(points, options) {
    const d = this.gen.curve(points, options);
    this.draw(d);
    return d;
  }
  path(d, options) {
    const drawing = this.gen.path(d, options);
    this.draw(drawing);
    return drawing;
  }
};

// packages/sloppy/src/svg.ts
init_define_import_meta_env();

// packages/sloppy/src/core.ts
init_define_import_meta_env();
var SVGNS = "http://www.w3.org/2000/svg";

// packages/sloppy/src/svg.ts
var RoughSVG = class {
  gen;
  svg;
  constructor(svg, config) {
    this.svg = svg;
    this.gen = new RoughGenerator(config);
  }
  draw(drawable) {
    const sets = drawable.sets || [];
    const o = drawable.options || this.getDefaultOptions();
    const doc = this.svg.ownerDocument || window.document;
    const g = doc.createElementNS(SVGNS, "g");
    const precision = drawable.options.fixedDecimalPlaceDigits;
    for (const drawing of sets) {
      let path2 = null;
      switch (drawing.type) {
        case "path": {
          path2 = doc.createElementNS(SVGNS, "path");
          path2.setAttribute("d", this.opsToPath(drawing, precision));
          path2.setAttribute("stroke", o.stroke);
          path2.setAttribute("stroke-width", `${o.strokeWidth}`);
          path2.setAttribute("fill", "none");
          if (o.strokeLineDash) {
            path2.setAttribute(
              "stroke-dasharray",
              o.strokeLineDash.join(" ").trim()
            );
          }
          if (o.strokeLineDashOffset) {
            path2.setAttribute("stroke-dashoffset", `${o.strokeLineDashOffset}`);
          }
          break;
        }
        case "fillPath": {
          path2 = doc.createElementNS(SVGNS, "path");
          path2.setAttribute("d", this.opsToPath(drawing, precision));
          path2.setAttribute("stroke", "none");
          path2.setAttribute("stroke-width", "0");
          path2.setAttribute("fill", o.fill || "");
          if (drawable.shape === "curve" || drawable.shape === "polygon") {
            path2.setAttribute("fill-rule", "evenodd");
          }
          break;
        }
        case "fillSketch": {
          path2 = this.fillSketch(doc, drawing, o);
          break;
        }
      }
      if (path2) {
        g.appendChild(path2);
      }
    }
    return g;
  }
  fillSketch(doc, drawing, o) {
    let fweight = o.fillWeight;
    if (fweight < 0) {
      fweight = o.strokeWidth / 2;
    }
    const path2 = doc.createElementNS(SVGNS, "path");
    path2.setAttribute("d", this.opsToPath(drawing, o.fixedDecimalPlaceDigits));
    path2.setAttribute("stroke", o.fill || "");
    path2.setAttribute("stroke-width", `${fweight}`);
    path2.setAttribute("fill", "none");
    if (o.fillLineDash) {
      path2.setAttribute("stroke-dasharray", o.fillLineDash.join(" ").trim());
    }
    if (o.fillLineDashOffset) {
      path2.setAttribute("stroke-dashoffset", `${o.fillLineDashOffset}`);
    }
    return path2;
  }
  get generator() {
    return this.gen;
  }
  getDefaultOptions() {
    return this.gen.defaultOptions;
  }
  opsToPath(drawing, fixedDecimalPlaceDigits) {
    return this.gen.opsToPath(drawing, fixedDecimalPlaceDigits);
  }
  line(x1, y1, x2, y2, options) {
    const d = this.gen.line(x1, y1, x2, y2, options);
    return this.draw(d);
  }
  rectangle(x, y, width, height, options) {
    const d = this.gen.rectangle(x, y, width, height, options);
    return this.draw(d);
  }
  ellipse(x, y, width, height, options) {
    const d = this.gen.ellipse(x, y, width, height, options);
    return this.draw(d);
  }
  circle(x, y, diameter, options) {
    const d = this.gen.circle(x, y, diameter, options);
    return this.draw(d);
  }
  linearPath(points, options) {
    const d = this.gen.linearPath(points, options);
    return this.draw(d);
  }
  polygon(points, options) {
    const d = this.gen.polygon(points, options);
    return this.draw(d);
  }
  ellipseArc(x, y, width, height, start, sweep, options) {
    const d = this.gen.ellipseArc(x, y, width, height, start, sweep, options);
    return this.draw(d);
  }
  curve(points, options) {
    const d = this.gen.curve(points, options);
    return this.draw(d);
  }
  path(d, options) {
    const drawing = this.gen.path(d, options);
    return this.draw(drawing);
  }
};

// packages/sloppy/src/rough.ts
var rough = {
  canvas(canvas, config) {
    return new RoughCanvas(canvas, config);
  },
  svg(svg, config) {
    return new RoughSVG(svg, config);
  },
  generator(config) {
    return new RoughGenerator(config);
  },
  newSeed() {
    return RoughGenerator.newSeed();
  }
};

// packages/element/src/geometricShapes.ts
init_define_import_meta_env();
var getCurvePathOps = (shape) => {
  if (!shape) {
    return [];
  }
  for (const set of shape.sets) {
    if (set.type === "path") {
      return set.ops;
    }
  }
  return shape.sets[0].ops;
};

// packages/element/src/shape.ts
init_define_import_meta_env();

// node_modules/.pnpm/perfect-freehand@1.2.0/node_modules/perfect-freehand/dist/esm/index.js
init_define_import_meta_env();
function $(e, t, u, x = (h) => h) {
  return e * x(0.5 - t * (0.5 - u));
}
function se(e) {
  return [-e[0], -e[1]];
}
function l(e, t) {
  return [e[0] + t[0], e[1] + t[1]];
}
function a(e, t) {
  return [e[0] - t[0], e[1] - t[1]];
}
function b(e, t) {
  return [e[0] * t, e[1] * t];
}
function he(e, t) {
  return [e[0] / t, e[1] / t];
}
function R(e) {
  return [e[1], -e[0]];
}
function B(e, t) {
  return e[0] * t[0] + e[1] * t[1];
}
function ue(e, t) {
  return e[0] === t[0] && e[1] === t[1];
}
function ge(e) {
  return Math.hypot(e[0], e[1]);
}
function de(e) {
  return e[0] * e[0] + e[1] * e[1];
}
function A(e, t) {
  return de(a(e, t));
}
function G(e) {
  return he(e, ge(e));
}
function ie(e, t) {
  return Math.hypot(e[1] - t[1], e[0] - t[0]);
}
function L(e, t, u) {
  let x = Math.sin(u), h = Math.cos(u), y = e[0] - t[0], n = e[1] - t[1], f = y * h - n * x, d = y * x + n * h;
  return [f + t[0], d + t[1]];
}
function K(e, t, u) {
  return l(e, b(a(t, e), u));
}
function ee(e, t, u) {
  return l(e, b(t, u));
}
var { min: C, PI: xe } = Math;
var pe = 0.275;
var V = xe + 1e-4;
function ce(e, t = {}) {
  let { size: u = 16, smoothing: x = 0.5, thinning: h = 0.5, simulatePressure: y = true, easing: n = (r) => r, start: f = {}, end: d = {}, last: D = false } = t, { cap: S = true, easing: j = (r) => r * (2 - r) } = f, { cap: q = true, easing: c = (r) => --r * r * r + 1 } = d;
  if (e.length === 0 || u <= 0)
    return [];
  let p = e[e.length - 1].runningLength, g = f.taper === false ? 0 : f.taper === true ? Math.max(u, p) : f.taper, T = d.taper === false ? 0 : d.taper === true ? Math.max(u, p) : d.taper, te = Math.pow(u * x, 2), _ = [], M = [], H = e.slice(0, 10).reduce((r, i) => {
    let o = i.pressure;
    if (y) {
      let s = C(1, i.distance / u), W = C(1, 1 - s);
      o = C(1, r + (W - r) * (s * pe));
    }
    return (r + o) / 2;
  }, e[0].pressure), m = $(u, h, e[e.length - 1].pressure, n), U, X = e[0].vector, z = e[0].point, F = z, O = z, E = F, J = false;
  for (let r = 0; r < e.length; r++) {
    let { pressure: i } = e[r], { point: o, vector: s, distance: W, runningLength: I } = e[r];
    if (r < e.length - 1 && p - I < 3)
      continue;
    if (h) {
      if (y) {
        let v = C(1, W / u), Z = C(1, 1 - v);
        i = C(1, H + (Z - H) * (v * pe));
      }
      m = $(u, h, i, n);
    } else
      m = u / 2;
    U === void 0 && (U = m);
    let le = I < g ? j(I / g) : 1, fe = p - I < T ? c((p - I) / T) : 1;
    m = Math.max(0.01, m * Math.min(le, fe));
    let re = (r < e.length - 1 ? e[r + 1] : e[r]).vector, Y = r < e.length - 1 ? B(s, re) : 1, be = B(s, X) < 0 && !J, ne = Y !== null && Y < 0;
    if (be || ne) {
      let v = b(R(X), m);
      for (let Z = 1 / 13, w = 0; w <= 1; w += Z)
        O = L(a(o, v), o, V * w), _.push(O), E = L(l(o, v), o, V * -w), M.push(E);
      z = O, F = E, ne && (J = true);
      continue;
    }
    if (J = false, r === e.length - 1) {
      let v = b(R(s), m);
      _.push(a(o, v)), M.push(l(o, v));
      continue;
    }
    let oe = b(R(K(re, s, Y)), m);
    O = a(o, oe), (r <= 1 || A(z, O) > te) && (_.push(O), z = O), E = l(o, oe), (r <= 1 || A(F, E) > te) && (M.push(E), F = E), H = i, X = s;
  }
  let P = e[0].point.slice(0, 2), k = e.length > 1 ? e[e.length - 1].point.slice(0, 2) : l(e[0].point, [1, 1]), Q = [], N = [];
  if (e.length === 1) {
    if (!(g || T) || D) {
      let r = ee(P, G(R(a(P, k))), -(U || m)), i = [];
      for (let o = 1 / 13, s = o; s <= 1; s += o)
        i.push(L(r, P, V * 2 * s));
      return i;
    }
  } else {
    if (!(g || T && e.length === 1))
      if (S)
        for (let i = 1 / 13, o = i; o <= 1; o += i) {
          let s = L(M[0], P, V * o);
          Q.push(s);
        }
      else {
        let i = a(_[0], M[0]), o = b(i, 0.5), s = b(i, 0.51);
        Q.push(a(P, o), a(P, s), l(P, s), l(P, o));
      }
    let r = R(se(e[e.length - 1].vector));
    if (T || g && e.length === 1)
      N.push(k);
    else if (q) {
      let i = ee(k, r, m);
      for (let o = 1 / 29, s = o; s < 1; s += o)
        N.push(L(i, k, V * 3 * s));
    } else
      N.push(l(k, b(r, m)), l(k, b(r, m * 0.99)), a(k, b(r, m * 0.99)), a(k, b(r, m)));
  }
  return _.concat(N, M.reverse(), Q);
}
function me(e, t = {}) {
  var q;
  let { streamline: u = 0.5, size: x = 16, last: h = false } = t;
  if (e.length === 0)
    return [];
  let y = 0.15 + (1 - u) * 0.85, n = Array.isArray(e[0]) ? e : e.map(({ x: c, y: p, pressure: g = 0.5 }) => [c, p, g]);
  if (n.length === 2) {
    let c = n[1];
    n = n.slice(0, -1);
    for (let p = 1; p < 5; p++)
      n.push(K(n[0], c, p / 4));
  }
  n.length === 1 && (n = [...n, [...l(n[0], [1, 1]), ...n[0].slice(2)]]);
  let f = [{ point: [n[0][0], n[0][1]], pressure: n[0][2] >= 0 ? n[0][2] : 0.25, vector: [1, 1], distance: 0, runningLength: 0 }], d = false, D = 0, S = f[0], j = n.length - 1;
  for (let c = 1; c < n.length; c++) {
    let p = h && c === j ? n[c].slice(0, 2) : K(S.point, n[c], y);
    if (ue(S.point, p))
      continue;
    let g = ie(p, S.point);
    if (D += g, c < j && !d) {
      if (D < x)
        continue;
      d = true;
    }
    S = { point: p, pressure: n[c][2] >= 0 ? n[c][2] : 0.5, vector: G(a(S.point, p)), distance: g, runningLength: D }, f.push(S);
  }
  return f[0].vector = ((q = f[1]) == null ? void 0 : q.vector) || [0, 0], f;
}
function ae(e, t = {}) {
  return ce(me(e, t), t);
}

// packages/laser-pointer/src/index.ts
init_define_import_meta_env();

// packages/laser-pointer/src/state.ts
init_define_import_meta_env();

// packages/laser-pointer/src/math.ts
init_define_import_meta_env();
function add([ax, ay, ar], [bx, by, br]) {
  return [ax + bx, ay + by, ar + br];
}
function sub([ax, ay, ar], [bx, by, br]) {
  return [ax - bx, ay - by, ar - br];
}
function smul([x, y, r], s) {
  return [x * s, y * s, r * s];
}
function norm([x, y, r]) {
  return [x / Math.sqrt(x ** 2 + y ** 2), y / Math.sqrt(x ** 2 + y ** 2), r];
}
function rot([x, y, r], rad) {
  return [
    Math.cos(rad) * x - Math.sin(rad) * y,
    Math.sin(rad) * x + Math.cos(rad) * y,
    r
  ];
}
function plerp(a2, b2, t) {
  return add(a2, smul(sub(b2, a2), t));
}
function angle(p, p1, p2) {
  return Math.atan2(p2[1] - p[1], p2[0] - p[0]) - Math.atan2(p1[1] - p[1], p1[0] - p[0]);
}
function normAngle(a2) {
  return Math.atan2(Math.sin(a2), Math.cos(a2));
}
function mag([x, y]) {
  return Math.sqrt(x ** 2 + y ** 2);
}
function dist([ax, ay], [bx, by]) {
  return Math.sqrt((bx - ax) ** 2 + (by - ay) ** 2);
}
function runLength(ps) {
  if (ps.length < 2) {
    return 0;
  }
  let len = 0;
  for (let i = 1; i <= ps.length - 1; i++) {
    len += dist(ps[i - 1], ps[i]);
  }
  len += dist(ps[ps.length - 2], ps[ps.length - 1]);
  return len;
}
var clamp2 = (v, min, max) => Math.max(min, Math.min(max, v));
function distancePointToSegment(p3, p1, p2) {
  const sMag = dist(p1, p2);
  if (sMag === 0) {
    return dist(p3, p1);
  }
  const u = clamp2(
    ((p3[0] - p1[0]) * (p2[0] - p1[0]) + (p3[1] - p1[1]) * (p2[1] - p1[1])) / sMag ** 2,
    0,
    1
  );
  const pi = [
    p1[0] + u * (p2[0] - p1[0]),
    p1[1] + u * (p2[1] - p1[1]),
    p3[2]
  ];
  return dist(pi, p3);
}

// packages/laser-pointer/src/simplify.ts
init_define_import_meta_env();
function douglasPeucker(points, epsilon) {
  if (epsilon === 0) {
    return points;
  }
  if (points.length <= 2) {
    return points;
  }
  const first = points[0];
  const last = points[points.length - 1];
  const [maxDistance, maxIndex] = points.reduce(
    ([maxDistance2, maxIndex2], point, index) => {
      const distance3 = distancePointToSegment(point, first, last);
      return distance3 > maxDistance2 ? [distance3, index] : [maxDistance2, maxIndex2];
    },
    [0, -1]
  );
  if (maxDistance >= epsilon) {
    const maxIndexPoint = points[maxIndex];
    return [
      ...douglasPeucker(
        [first, ...points.slice(1, maxIndex), maxIndexPoint],
        epsilon
      ).slice(0, -1),
      maxIndexPoint,
      ...douglasPeucker(
        [maxIndexPoint, ...points.slice(maxIndex, -1), last],
        epsilon
      ).slice(1)
    ];
  }
  return [first, last];
}

// packages/laser-pointer/src/state.ts
var LaserPointer = class _LaserPointer {
  static defaults = {
    size: 2,
    streamline: 0.45,
    simplify: 0.1,
    simplifyPhase: "output",
    keepHead: false,
    sizeMapping: () => 1
  };
  static constants = {
    cornerDetectionMaxAngle: 75,
    cornerDetectionVariance: (s) => s > 35 ? 0.5 : 1,
    maxTailLength: 50
  };
  options;
  constructor(options) {
    this.options = Object.assign({}, _LaserPointer.defaults, options);
  }
  originalPoints = [];
  stablePoints = [];
  tailPoints = [];
  isFresh = true;
  get lastPoint() {
    return this.tailPoints[this.tailPoints.length - 1] ?? this.stablePoints[this.stablePoints.length - 1];
  }
  addPoint(point) {
    const lastPoint = this.originalPoints[this.originalPoints.length - 1];
    if (lastPoint && lastPoint[0] === point[0] && lastPoint[1] === point[1]) {
      return;
    }
    this.originalPoints.push(point);
    if (this.isFresh) {
      this.isFresh = false;
      this.stablePoints.push(point);
      return;
    }
    if (this.options.streamline > 0) {
      point = plerp(this.lastPoint, point, 1 - this.options.streamline);
    }
    this.tailPoints.push(point);
    if (runLength(this.tailPoints) > _LaserPointer.constants.maxTailLength) {
      this.stabilizeTail();
    }
  }
  close() {
    this.stabilizeTail();
  }
  stabilizeTail() {
    if (this.options.simplify > 0 && this.options.simplifyPhase === "tail") {
      throw new Error("Not implemented yet");
    } else {
      this.stablePoints.push(...this.tailPoints);
      this.tailPoints = [];
    }
  }
  getSize(sizeOverride, pressure, index, totalLength, runningLength) {
    return (sizeOverride ?? this.options.size) * this.options.sizeMapping({
      pressure,
      runningLength,
      currentIndex: index,
      totalLength
    });
  }
  getStrokeOutline(sizeOverride) {
    if (this.isFresh) {
      return [];
    }
    let points = [...this.stablePoints, ...this.tailPoints];
    if (this.options.simplify > 0 && this.options.simplifyPhase === "input") {
      points = douglasPeucker(points, this.options.simplify);
    }
    const len = points.length;
    if (len === 0) {
      return [];
    }
    if (len === 1) {
      const c = points[0];
      const size = this.getSize(sizeOverride, c[2], 0, len, 0);
      if (size < 0.5) {
        return [];
      }
      const ps = [];
      for (let theta = 0; theta <= Math.PI * 2; theta += Math.PI / 16) {
        ps.push(add(c, smul(rot([1, 0, 0], theta), size)));
      }
      ps.push(
        add(
          c,
          smul(
            [1, 0, 0],
            this.getSize(sizeOverride, c[2], 0, len, 0)
          )
        )
      );
      return ps;
    }
    if (len === 2) {
      const c = points[0];
      const n = points[1];
      const cSize = this.getSize(sizeOverride, c[2], 0, len, 0);
      const nSize = this.getSize(sizeOverride, n[2], 0, len, 0);
      if (cSize < 0.5 || nSize < 0.5) {
        return [];
      }
      const ps = [];
      const pAngle = angle(c, [c[0], c[1] - 100, c[2]], n);
      for (let theta = pAngle; theta <= Math.PI + pAngle; theta += Math.PI / 16) {
        ps.push(add(c, smul(rot([1, 0, 0], theta), cSize)));
      }
      for (let theta = Math.PI + pAngle; theta <= Math.PI * 2 + pAngle; theta += Math.PI / 16) {
        ps.push(add(n, smul(rot([1, 0, 0], theta), nSize)));
      }
      ps.push(ps[0]);
      return ps;
    }
    const forwardPoints = [];
    const backwardPoints = [];
    let speed = 0;
    let prevSpeed = 0;
    let visibleStartIndex = 0;
    let runningLength = 0;
    for (let i = 1; i < len - 1; i++) {
      const p = points[i - 1];
      const c = points[i];
      const n = points[i + 1];
      const pressure = c[2];
      const d = dist(p, c);
      runningLength += d;
      speed = prevSpeed + (d - prevSpeed) * 0.2;
      const cSize = this.getSize(sizeOverride, pressure, i, len, runningLength);
      if (cSize === 0) {
        visibleStartIndex = i + 1;
        continue;
      }
      const dirPC = norm(sub(p, c));
      const dirNC = norm(sub(n, c));
      const p1dirPC = rot(dirPC, Math.PI / 2);
      const p2dirPC = rot(dirPC, -Math.PI / 2);
      const p1dirNC = rot(dirNC, Math.PI / 2);
      const p2dirNC = rot(dirNC, -Math.PI / 2);
      const p1PC = add(c, smul(p1dirPC, cSize));
      const p2PC = add(c, smul(p2dirPC, cSize));
      const p1NC = add(c, smul(p1dirNC, cSize));
      const p2NC = add(c, smul(p2dirNC, cSize));
      const ftdir = add(p1dirPC, p2dirNC);
      const btdir = add(p2dirPC, p1dirNC);
      const paPC = add(
        c,
        smul(mag(ftdir) === 0 ? dirPC : norm(ftdir), cSize)
      );
      const paNC = add(
        c,
        smul(mag(btdir) === 0 ? dirNC : norm(btdir), cSize)
      );
      const cAngle = normAngle(angle(c, p, n));
      const D_ANGLE = _LaserPointer.constants.cornerDetectionMaxAngle / 180 * Math.PI * _LaserPointer.constants.cornerDetectionVariance(speed);
      if (Math.abs(cAngle) < D_ANGLE) {
        const tAngle = Math.abs(normAngle(Math.PI - cAngle));
        if (tAngle === 0) {
          continue;
        }
        if (cAngle < 0) {
          backwardPoints.push(p2PC, paNC);
          for (let theta = 0; theta <= tAngle; theta += tAngle / 4) {
            forwardPoints.push(add(c, rot(smul(p1dirPC, cSize), theta)));
          }
          for (let theta = tAngle; theta >= 0; theta -= tAngle / 4) {
            backwardPoints.push(add(c, rot(smul(p1dirPC, cSize), theta)));
          }
          backwardPoints.push(paNC, p1NC);
        } else {
          forwardPoints.push(p1PC, paPC);
          for (let theta = 0; theta <= tAngle; theta += tAngle / 4) {
            backwardPoints.push(
              add(c, rot(smul(p1dirPC, -cSize), -theta))
            );
          }
          for (let theta = tAngle; theta >= 0; theta -= tAngle / 4) {
            forwardPoints.push(
              add(c, rot(smul(p1dirPC, -cSize), -theta))
            );
          }
          forwardPoints.push(paPC, p2NC);
        }
      } else {
        forwardPoints.push(paPC);
        backwardPoints.push(paNC);
      }
      prevSpeed = speed;
    }
    if (visibleStartIndex >= len - 2) {
      if (this.options.keepHead) {
        const c = points[len - 1];
        const ps = [];
        for (let theta = 0; theta <= Math.PI * 2; theta += Math.PI / 16) {
          ps.push(
            add(
              c,
              smul(rot([1, 0, 0], theta), this.options.size)
            )
          );
        }
        ps.push(add(c, smul([1, 0, 0], this.options.size)));
        return ps;
      }
      return [];
    }
    const first = points[visibleStartIndex];
    const second = points[visibleStartIndex + 1];
    const penultimate = points[len - 2];
    const ultimate = points[len - 1];
    const dirFS = norm(sub(second, first));
    const dirPU = norm(sub(penultimate, ultimate));
    const ppdirFS = rot(dirFS, -Math.PI / 2);
    const ppdirPU = rot(dirPU, Math.PI / 2);
    const startCapSize = this.getSize(sizeOverride, first[2], 0, len, 0);
    const startCap = [];
    const endCapSize = this.options.keepHead ? this.options.size : this.getSize(sizeOverride, penultimate[2], len - 2, len, runningLength);
    const endCap = [];
    if (startCapSize > 0.1) {
      for (let theta = 0; theta <= Math.PI; theta += Math.PI / 16) {
        startCap.unshift(
          add(first, rot(smul(ppdirFS, startCapSize), -theta))
        );
      }
      startCap.unshift(add(first, smul(ppdirFS, -startCapSize)));
    } else {
      startCap.push(first);
    }
    for (let theta = 0; theta <= Math.PI * 3; theta += Math.PI / 16) {
      endCap.push(add(ultimate, rot(smul(ppdirPU, -endCapSize), -theta)));
    }
    const strokeOutline = [
      ...startCap,
      ...forwardPoints,
      ...endCap.reverse(),
      ...backwardPoints.reverse()
    ];
    if (startCap.length > 0) {
      strokeOutline.push(startCap[0]);
    }
    if (this.options.simplify > 0 && this.options.simplifyPhase === "output") {
      return douglasPeucker(strokeOutline, this.options.simplify);
    }
    return strokeOutline;
  }
};

// packages/element/src/renderCache.ts
init_define_import_meta_env();
var elementWithCanvasCache = /* @__PURE__ */ new WeakMap();

// packages/element/src/heading.ts
init_define_import_meta_env();
var HEADING_RIGHT = [1, 0];
var HEADING_DOWN = [0, 1];
var HEADING_LEFT = [-1, 0];
var HEADING_UP = [0, -1];
var vectorToHeading = (vec) => {
  const [x, y] = vec;
  const absX = Math.abs(x);
  const absY = Math.abs(y);
  if (x > absY) {
    return HEADING_RIGHT;
  } else if (x <= -absY) {
    return HEADING_LEFT;
  } else if (y > absX) {
    return HEADING_DOWN;
  }
  return HEADING_UP;
};
var headingForPoint = (p, o) => vectorToHeading(vectorFromPoint(p, o));
var headingForPointIsHorizontal = (p, o) => headingIsHorizontal(headingForPoint(p, o));
var compareHeading = (a2, b2) => a2[0] === b2[0] && a2[1] === b2[1];
var headingIsHorizontal = (a2) => compareHeading(a2, HEADING_RIGHT) || compareHeading(a2, HEADING_LEFT);
var headingForPointFromDiamondElement = (element, aabb, point) => {
  const midPoint = getCenterForBounds(aabb);
  if (isDevEnv() || isTestEnv()) {
    invariant(
      element.width > 0 && element.height > 0,
      "Diamond element has no width or height"
    );
    invariant(
      !pointsEqual(midPoint, point),
      "The point is too close to the element mid point to determine heading"
    );
  }
  const SHRINK = 0.95;
  const top = pointFromVector(
    vectorScale(
      vectorFromPoint(
        pointRotateRads(
          pointFrom(element.x + element.width / 2, element.y),
          midPoint,
          element.angle
        ),
        midPoint
      ),
      SHRINK
    ),
    midPoint
  );
  const right = pointFromVector(
    vectorScale(
      vectorFromPoint(
        pointRotateRads(
          pointFrom(
            element.x + element.width,
            element.y + element.height / 2
          ),
          midPoint,
          element.angle
        ),
        midPoint
      ),
      SHRINK
    ),
    midPoint
  );
  const bottom = pointFromVector(
    vectorScale(
      vectorFromPoint(
        pointRotateRads(
          pointFrom(
            element.x + element.width / 2,
            element.y + element.height
          ),
          midPoint,
          element.angle
        ),
        midPoint
      ),
      SHRINK
    ),
    midPoint
  );
  const left = pointFromVector(
    vectorScale(
      vectorFromPoint(
        pointRotateRads(
          pointFrom(element.x, element.y + element.height / 2),
          midPoint,
          element.angle
        ),
        midPoint
      ),
      SHRINK
    ),
    midPoint
  );
  if (vectorCross(vectorFromPoint(point, top), vectorFromPoint(top, right)) <= 0 && vectorCross(vectorFromPoint(point, top), vectorFromPoint(top, left)) > 0) {
    return headingForPoint(top, midPoint);
  } else if (vectorCross(
    vectorFromPoint(point, right),
    vectorFromPoint(right, bottom)
  ) <= 0 && vectorCross(vectorFromPoint(point, right), vectorFromPoint(right, top)) > 0) {
    return headingForPoint(right, midPoint);
  } else if (vectorCross(
    vectorFromPoint(point, bottom),
    vectorFromPoint(bottom, left)
  ) <= 0 && vectorCross(
    vectorFromPoint(point, bottom),
    vectorFromPoint(bottom, right)
  ) > 0) {
    return headingForPoint(bottom, midPoint);
  } else if (vectorCross(vectorFromPoint(point, left), vectorFromPoint(left, top)) <= 0 && vectorCross(vectorFromPoint(point, left), vectorFromPoint(left, bottom)) > 0) {
    return headingForPoint(left, midPoint);
  }
  if (vectorCross(
    vectorFromPoint(point, midPoint),
    vectorFromPoint(top, midPoint)
  ) <= 0 && vectorCross(
    vectorFromPoint(point, midPoint),
    vectorFromPoint(right, midPoint)
  ) > 0) {
    const p2 = element.width > element.height ? top : right;
    return headingForPoint(p2, midPoint);
  } else if (vectorCross(
    vectorFromPoint(point, midPoint),
    vectorFromPoint(right, midPoint)
  ) <= 0 && vectorCross(
    vectorFromPoint(point, midPoint),
    vectorFromPoint(bottom, midPoint)
  ) > 0) {
    const p2 = element.width > element.height ? bottom : right;
    return headingForPoint(p2, midPoint);
  } else if (vectorCross(
    vectorFromPoint(point, midPoint),
    vectorFromPoint(bottom, midPoint)
  ) <= 0 && vectorCross(
    vectorFromPoint(point, midPoint),
    vectorFromPoint(left, midPoint)
  ) > 0) {
    const p2 = element.width > element.height ? bottom : left;
    return headingForPoint(p2, midPoint);
  }
  const p = element.width > element.height ? top : left;
  return headingForPoint(p, midPoint);
};
var headingForPointFromElement = (element, aabb, p) => {
  const SEARCH_CONE_MULTIPLIER = 2;
  const midPoint = getCenterForBounds(aabb);
  if (element.type === "diamond") {
    return headingForPointFromDiamondElement(element, aabb, p);
  }
  const topLeft = pointScaleFromOrigin(
    pointFrom(aabb[0], aabb[1]),
    midPoint,
    SEARCH_CONE_MULTIPLIER
  );
  const topRight = pointScaleFromOrigin(
    pointFrom(aabb[2], aabb[1]),
    midPoint,
    SEARCH_CONE_MULTIPLIER
  );
  const bottomLeft = pointScaleFromOrigin(
    pointFrom(aabb[0], aabb[3]),
    midPoint,
    SEARCH_CONE_MULTIPLIER
  );
  const bottomRight = pointScaleFromOrigin(
    pointFrom(aabb[2], aabb[3]),
    midPoint,
    SEARCH_CONE_MULTIPLIER
  );
  return triangleIncludesPoint(
    [topLeft, topRight, midPoint],
    p
  ) ? HEADING_UP : triangleIncludesPoint(
    [topRight, bottomRight, midPoint],
    p
  ) ? HEADING_RIGHT : triangleIncludesPoint(
    [bottomRight, bottomLeft, midPoint],
    p
  ) ? HEADING_DOWN : HEADING_LEFT;
};
var flipHeading = (h) => [
  h[0] === 0 ? 0 : h[0] > 0 ? -1 : 1,
  h[1] === 0 ? 0 : h[1] > 0 ? -1 : 1
];

// packages/element/src/comparisons.ts
init_define_import_meta_env();
var hasBackground = (type) => type === "rectangle" || type === "stickynote" || type === "iframe" || type === "embeddable" || type === "ellipse" || type === "diamond" || type === "line" || type === "freedraw" || type === "autoshape" || // tool-only type; makes the `G` background shortcut work for bucket fill
type === "bucketfill";
var canChangeRoundness = (type) => type === "rectangle" || type === "iframe" || type === "embeddable" || type === "line" || type === "diamond" || type === "stickynote" || type === "image";

// packages/element/src/shape.ts
var NOT_DRAWN_KEYS = /* @__PURE__ */ new Set([
  "x",
  "y",
  "version",
  "versionNonce",
  "updated",
  "index",
  "customData"
]);
var SAME_DATA = { ignoreUndefined: true };
var isDrawnTheSame = (a2, b2) => {
  const propsA = a2;
  const propsB = b2;
  for (const key of Object.keys(propsB)) {
    if (!NOT_DRAWN_KEYS.has(key) && !isDeepEqual(propsA[key], propsB[key], SAME_DATA)) {
      return false;
    }
  }
  for (const key of Object.keys(propsA)) {
    if (!NOT_DRAWN_KEYS.has(key) && !(key in propsB) && propsA[key] !== void 0) {
      return false;
    }
  }
  return true;
};
var ShapeCache = class _ShapeCache {
  static rg = new RoughGenerator();
  static cache = /* @__PURE__ */ new WeakMap();
  /**
   * Retrieves shape from cache if available. Use this only if shape
   * is optional and you have a fallback in case it's not cached.
   */
  static get = (element, theme) => {
    const cached = _ShapeCache.cache.get(element);
    if (cached && (theme === null || cached.theme === theme)) {
      return cached.shape;
    }
    return void 0;
  };
  static delete = (element) => {
    _ShapeCache.cache.delete(element);
    elementWithCanvasCache.delete(element);
  };
  /**
   * Hands what's cached for `from` over to `to`, another object for the same
   * element, when both are drawn the same: `to` only is somewhere else, or
   * another revision. An element replaced by a moved copy of itself (e.g. one
   * a collaborator drags) then keeps its shape and its bitmap, instead of
   * generating both again every time it moves.
   */
  static inherit = (from, to) => {
    const shape = _ShapeCache.cache.get(from);
    const withCanvas = elementWithCanvasCache.get(from);
    if (from === to || !shape && !withCanvas || !isDrawnTheSame(from, to)) {
      return;
    }
    if (shape && !_ShapeCache.cache.has(to)) {
      _ShapeCache.cache.set(to, shape);
    }
    if (withCanvas && !elementWithCanvasCache.has(to)) {
      elementWithCanvasCache.set(to, {
        ...withCanvas,
        element: to,
        // the renderer goes by the crop object, and `to` has its own
        imageCrop: isImageElement(to) ? to.crop : null
      });
    }
  };
  static destroy = () => {
    _ShapeCache.cache = /* @__PURE__ */ new WeakMap();
  };
  /**
   * Generates & caches shape for element if not already cached, otherwise
   * returns cached shape.
   */
  static generateElementShape = (element, renderConfig) => {
    const cachedShape = renderConfig?.isExporting ? renderConfig.exportTile?.shapes.get(element) : _ShapeCache.get(element, renderConfig ? renderConfig.theme : null);
    if (cachedShape !== void 0) {
      return cachedShape;
    }
    elementWithCanvasCache.delete(element);
    const shape = _generateElementShape(
      element,
      _ShapeCache.rg,
      renderConfig || {
        isExporting: false,
        canvasBackgroundColor: COLOR_PALETTE.white,
        embedsValidationStatus: null,
        theme: THEME.LIGHT
      }
    );
    if (renderConfig?.isExporting) {
      renderConfig.exportTile?.shapes.set(element, shape);
    } else {
      _ShapeCache.cache.set(element, {
        shape,
        theme: renderConfig?.theme || THEME.LIGHT
      });
    }
    return shape;
  };
};
var getDashArrayDashed = (strokeWidth) => [8, 8 + strokeWidth];
var getDashArrayDotted = (strokeWidth) => [1.5, 6 + strokeWidth];
function adjustRoughness(element) {
  const roughness = element.roughness;
  const maxSize = Math.max(element.width, element.height);
  const minSize = Math.min(element.width, element.height);
  if (
    // both sides relatively big
    minSize >= 20 && maxSize >= 50 || // is round & both sides above 15px
    minSize >= 15 && !!element.roundness && canChangeRoundness(element.type) || // relatively long linear element
    isLinearElement(element) && maxSize >= 50
  ) {
    return roughness;
  }
  return Math.min(roughness / (maxSize < 10 ? 3 : 2), 2.5);
}
var generateRoughOptions = (element, continuousPath = false, isDarkMode = false) => {
  const options = {
    seed: element.seed,
    strokeLineDash: element.strokeStyle === "dashed" ? getDashArrayDashed(element.strokeWidth) : element.strokeStyle === "dotted" ? getDashArrayDotted(element.strokeWidth) : void 0,
    // for non-solid strokes, disable multiStroke because it tends to make
    // dashes/dots overlay each other
    disableMultiStroke: element.strokeStyle !== "solid",
    // for non-solid strokes, increase the width a bit to make it visually
    // similar to solid strokes, because we're also disabling multiStroke
    strokeWidth: element.strokeStyle !== "solid" ? element.strokeWidth + 0.5 : element.strokeWidth,
    // when increasing strokeWidth, we must explicitly set fillWeight and
    // hachureGap because if not specified, roughjs uses strokeWidth to
    // calculate them (and we don't want the fills to be modified)
    fillWeight: element.strokeWidth / 2,
    hachureGap: element.strokeWidth * 4,
    roughness: adjustRoughness(element),
    stroke: applyDarkModeFilter(element.strokeColor, isDarkMode),
    preserveVertices: continuousPath || element.roughness < ROUGHNESS.cartoonist
  };
  switch (element.type) {
    case "rectangle":
    case "iframe":
    case "embeddable":
    case "diamond":
    case "ellipse": {
      options.fillStyle = element.fillStyle;
      options.fill = isTransparent(element.backgroundColor) ? void 0 : applyDarkModeFilter(element.backgroundColor, isDarkMode);
      if (element.type === "ellipse") {
        options.curveFitting = 1;
      }
      return options;
    }
    case "line":
    case "freedraw": {
      if (isPathALoop(element.points)) {
        options.fillStyle = element.fillStyle;
        options.fill = element.backgroundColor === "transparent" ? void 0 : applyDarkModeFilter(element.backgroundColor, isDarkMode);
      }
      return options;
    }
    case "arrow":
      return options;
    default: {
      throw new Error(`Unimplemented type ${element.type}`);
    }
  }
};
var modifyIframeLikeForRoughOptions = (element, isExporting, embedsValidationStatus) => {
  if (isIframeLikeElement(element) && (isExporting || isEmbeddableElement(element) && embedsValidationStatus?.get(element.id) !== true) && isTransparent(element.backgroundColor) && isTransparent(element.strokeColor)) {
    return {
      ...element,
      roughness: 0,
      backgroundColor: "#d3d3d3",
      fillStyle: "solid"
    };
  } else if (isIframeElement(element)) {
    return {
      ...element,
      strokeColor: isTransparent(element.strokeColor) ? "#000000" : element.strokeColor,
      backgroundColor: isTransparent(element.backgroundColor) ? "#f4f4f6" : element.backgroundColor
    };
  }
  return element;
};
var generateArrowheadCardinalityOne = (generator, arrowheadPoints, lineOptions) => {
  if (arrowheadPoints === null) {
    return [];
  }
  const [, , x3, y3, x4, y4] = arrowheadPoints;
  return [generator.line(x3, y3, x4, y4, lineOptions)];
};
var generateArrowheadLinesToTip = (generator, arrowheadPoints, lineOptions) => {
  if (arrowheadPoints === null) {
    return [];
  }
  const [x2, y2, x3, y3, x4, y4] = arrowheadPoints;
  return [
    generator.line(x3, y3, x2, y2, lineOptions),
    generator.line(x4, y4, x2, y2, lineOptions)
  ];
};
var getArrowheadLineOptions = (element, options) => {
  const lineOptions = { ...options };
  if (element.strokeStyle === "dotted") {
    const dash = getDashArrayDotted(element.strokeWidth - 1);
    lineOptions.strokeLineDash = [dash[0], dash[1] - 1];
  } else {
    delete lineOptions.strokeLineDash;
  }
  lineOptions.roughness = Math.min(1, lineOptions.roughness || 0);
  return lineOptions;
};
var generateArrowheadOutlineCircle = (generator, options, strokeColor, arrowheadPoints, fill, diameterScale = 1) => {
  if (arrowheadPoints === null) {
    return [];
  }
  const [x, y, diameter] = arrowheadPoints;
  const circleOptions = {
    ...options,
    stroke: strokeColor,
    roughness: Math.min(0.5, options.roughness || 0),
    // a second stroke would stray from the fill
    disableMultiStroke: true
  };
  delete circleOptions.strokeLineDash;
  return [
    fillArrowheadOutline(
      generator.circle(x, y, diameter * diameterScale, circleOptions),
      fill
    )
  ];
};
var fillArrowheadOutline = (outline, fill) => {
  const ops = outline.sets.flatMap((set) => set.ops).map(
    (op, index) => index > 0 && op.op === "move" ? { ...op, op: "lineTo" } : op
  );
  return {
    ...outline,
    options: { ...outline.options, fill },
    sets: [{ type: "fillPath", ops }, ...outline.sets]
  };
};
var getArrowheadShapes = (element, shape, position, arrowhead, generator, options, canvasBackgroundColor, isDarkMode) => {
  if (arrowhead === null) {
    return [];
  }
  const strokeColor = applyDarkModeFilter(element.strokeColor, isDarkMode);
  const backgroundFillColor = applyDarkModeFilter(
    canvasBackgroundColor,
    isDarkMode
  );
  switch (arrowhead) {
    case "circle":
    case "circle_outline": {
      return generateArrowheadOutlineCircle(
        generator,
        options,
        strokeColor,
        getArrowheadPoints(element, shape, position, arrowhead),
        arrowhead === "circle_outline" ? backgroundFillColor : strokeColor
      );
    }
    case "triangle":
    case "triangle_outline": {
      const arrowheadPoints = getArrowheadPoints(
        element,
        shape,
        position,
        arrowhead
      );
      if (arrowheadPoints === null) {
        return [];
      }
      const [x, y, x2, y2, x3, y3] = arrowheadPoints;
      const triangleOptions = {
        ...options,
        roughness: Math.min(1, options.roughness || 0),
        // a second stroke would stray from the fill
        disableMultiStroke: true,
        // keep the corners of the small polygon in place, only bow the edges
        preserveVertices: true
      };
      delete triangleOptions.strokeLineDash;
      return [
        fillArrowheadOutline(
          generator.polygon(
            [
              [x, y],
              [x2, y2],
              [x3, y3]
            ],
            triangleOptions
          ),
          arrowhead === "triangle_outline" ? backgroundFillColor : strokeColor
        )
      ];
    }
    case "diamond":
    case "diamond_outline": {
      const arrowheadPoints = getArrowheadPoints(
        element,
        shape,
        position,
        arrowhead
      );
      if (arrowheadPoints === null) {
        return [];
      }
      const [x, y, x2, y2, x3, y3, x4, y4] = arrowheadPoints;
      const diamondOptions = {
        ...options,
        roughness: Math.min(1, options.roughness || 0),
        // a second stroke would stray from the fill
        disableMultiStroke: true,
        // keep the corners of the small polygon in place, only bow the edges
        preserveVertices: true
      };
      delete diamondOptions.strokeLineDash;
      return [
        fillArrowheadOutline(
          generator.polygon(
            [
              [x, y],
              [x2, y2],
              [x3, y3],
              [x4, y4]
            ],
            diamondOptions
          ),
          arrowhead === "diamond_outline" ? backgroundFillColor : strokeColor
        )
      ];
    }
    case "cardinality_one":
      return generateArrowheadCardinalityOne(
        generator,
        getArrowheadPoints(element, shape, position, arrowhead),
        getArrowheadLineOptions(element, options)
      );
    case "cardinality_many":
      return generateArrowheadLinesToTip(
        generator,
        getArrowheadPoints(element, shape, position, arrowhead),
        getArrowheadLineOptions(element, options)
      );
    case "cardinality_one_or_many": {
      const lineOptions = getArrowheadLineOptions(element, options);
      return [
        ...generateArrowheadLinesToTip(
          generator,
          getArrowheadPoints(element, shape, position, "cardinality_many"),
          lineOptions
        ),
        ...generateArrowheadCardinalityOne(
          generator,
          getArrowheadPoints(
            element,
            shape,
            position,
            "cardinality_one",
            CARDINALITY_ONE_OR_MANY_BAR_OFFSET
          ),
          lineOptions
        )
      ];
    }
    case "cardinality_exactly_one": {
      const lineOptions = getArrowheadLineOptions(element, options);
      return [
        ...generateArrowheadCardinalityOne(
          generator,
          getArrowheadPoints(
            element,
            shape,
            position,
            "cardinality_one",
            CARDINALITY_INNER_BAR_OFFSET
          ),
          lineOptions
        ),
        ...generateArrowheadCardinalityOne(
          generator,
          getArrowheadPoints(element, shape, position, "cardinality_one"),
          lineOptions
        )
      ];
    }
    case "cardinality_zero_or_one": {
      const lineOptions = getArrowheadLineOptions(element, options);
      return [
        ...generateArrowheadOutlineCircle(
          generator,
          options,
          strokeColor,
          getArrowheadPoints(
            element,
            shape,
            position,
            "circle_outline",
            CARDINALITY_ZERO_CIRCLE_OFFSET
          ),
          backgroundFillColor,
          CARDINALITY_ZERO_CIRCLE_SCALE
        ),
        ...generateArrowheadCardinalityOne(
          generator,
          getArrowheadPoints(
            element,
            shape,
            position,
            "cardinality_one",
            CARDINALITY_INNER_BAR_OFFSET
          ),
          lineOptions
        )
      ];
    }
    case "cardinality_zero_or_many": {
      const lineOptions = getArrowheadLineOptions(element, options);
      return [
        ...generateArrowheadLinesToTip(
          generator,
          getArrowheadPoints(element, shape, position, "cardinality_many"),
          lineOptions
        ),
        ...generateArrowheadOutlineCircle(
          generator,
          options,
          strokeColor,
          getArrowheadPoints(
            element,
            shape,
            position,
            "circle_outline",
            CARDINALITY_ZERO_CIRCLE_OFFSET
          ),
          backgroundFillColor,
          CARDINALITY_ZERO_CIRCLE_SCALE
        )
      ];
    }
    case "bar":
    case "arrow":
    default: {
      return generateArrowheadLinesToTip(
        generator,
        getArrowheadPoints(element, shape, position, arrowhead),
        getArrowheadLineOptions(element, options)
      );
    }
  }
};
var getFreedrawFillCurvePoints = (element) => simplify(element.points, 0.75);
var freedrawFillPolygonCache = /* @__PURE__ */ new WeakMap();
var getFreedrawFillPolygon = (element) => {
  const cached = freedrawFillPolygonCache.get(element);
  if (cached?.version === element.version) {
    return cached.polygon;
  }
  const ops = new RoughGenerator().curve(getFreedrawFillCurvePoints(element), {
    roughness: 0,
    disableMultiStroke: true
  }).sets[0].ops;
  const bezierPoints = [];
  for (const { data } of ops) {
    for (let i = 0; i < data.length; i += 2) {
      bezierPoints.push(pointFrom(data[i], data[i + 1]));
    }
  }
  const polygon3 = polygonFromPoints(
    pointsOnBezierCurves(bezierPoints, 0.5)
  );
  freedrawFillPolygonCache.set(element, { version: element.version, polygon: polygon3 });
  return polygon3;
};
var generateLinearCollisionShape = (element, elementsMap) => {
  const generator = new RoughGenerator();
  const options = {
    seed: element.seed,
    disableMultiStroke: true,
    disableMultiStrokeFill: true,
    roughness: 0,
    preserveVertices: true
  };
  const center = elementCenterPoint(element, elementsMap);
  switch (element.type) {
    case "line":
    case "arrow": {
      const points = element.points.length ? element.points : [pointFrom(0, 0)];
      if (isElbowArrow(element)) {
        return generator.path(
          generateElbowArrowShape(points, ELBOW_ARROW_CORNER_RADIUS),
          options
        ).sets[0].ops;
      } else if (!element.roundness) {
        return points.map((point, idx) => {
          const p = pointRotateRads(
            pointFrom(element.x + point[0], element.y + point[1]),
            center,
            element.angle
          );
          return {
            op: idx === 0 ? "move" : "lineTo",
            data: pointFrom(p[0] - element.x, p[1] - element.y)
          };
        });
      }
      return generator.curve(points, options).sets[0].ops.slice(0, element.points.length).map((op, i) => {
        if (i === 0) {
          const p = pointRotateRads(
            pointFrom(
              element.x + op.data[0],
              element.y + op.data[1]
            ),
            center,
            element.angle
          );
          return {
            op: "move",
            data: pointFrom(p[0] - element.x, p[1] - element.y)
          };
        }
        return {
          op: "bcurveTo",
          data: [
            pointRotateRads(
              pointFrom(
                element.x + op.data[0],
                element.y + op.data[1]
              ),
              center,
              element.angle
            ),
            pointRotateRads(
              pointFrom(
                element.x + op.data[2],
                element.y + op.data[3]
              ),
              center,
              element.angle
            ),
            pointRotateRads(
              pointFrom(
                element.x + op.data[4],
                element.y + op.data[5]
              ),
              center,
              element.angle
            )
          ].map(
            (p) => pointFrom(p[0] - element.x, p[1] - element.y)
          ).flat()
        };
      });
    }
    case "freedraw": {
      const outlinePoints = getFreedrawOutlinePoints(element);
      if (outlinePoints.length < 2) {
        return [];
      }
      const collisionOutline = element.strokeOptions?.variability === "constant" ? simplify(
        outlinePoints,
        CONSTANT_WIDTH_FREEDRAW.COLLISION_SIMPLIFY_TOLERANCE
      ) : outlinePoints;
      if (collisionOutline.length < 2) {
        return [];
      }
      const [firstX, firstY] = collisionOutline[0];
      const [lastX, lastY] = collisionOutline[collisionOutline.length - 1];
      const closedOutline = firstX === lastX && firstY === lastY ? collisionOutline : [...collisionOutline, collisionOutline[0]];
      return closedOutline.map((point, idx) => {
        const p = pointRotateRads(
          pointFrom(element.x + point[0], element.y + point[1]),
          center,
          element.angle
        );
        return {
          op: idx === 0 ? "move" : "lineTo",
          data: pointFrom(p[0] - element.x, p[1] - element.y)
        };
      });
    }
  }
};
var _generateElementShape = (element, generator, {
  isExporting,
  canvasBackgroundColor,
  embedsValidationStatus,
  theme
}) => {
  const isDarkMode = theme === THEME.DARK;
  switch (element.type) {
    case "rectangle":
    case "iframe":
    case "embeddable": {
      let shape;
      if (element.roundness) {
        const w = element.width;
        const h = element.height;
        const r = getCornerRadius(Math.min(w, h), element);
        shape = generator.path(
          `M ${r} 0 L ${w - r} 0 Q ${w} 0, ${w} ${r} L ${w} ${h - r} Q ${w} ${h}, ${w - r} ${h} L ${r} ${h} Q 0 ${h}, 0 ${h - r} L 0 ${r} Q 0 0, ${r} 0`,
          generateRoughOptions(
            modifyIframeLikeForRoughOptions(
              element,
              isExporting,
              embedsValidationStatus
            ),
            true,
            isDarkMode
          )
        );
      } else {
        shape = generator.rectangle(
          0,
          0,
          element.width,
          element.height,
          generateRoughOptions(
            modifyIframeLikeForRoughOptions(
              element,
              isExporting,
              embedsValidationStatus
            ),
            false,
            isDarkMode
          )
        );
      }
      return shape;
    }
    case "diamond": {
      let shape;
      const [topX, topY, rightX, rightY, bottomX, bottomY, leftX, leftY] = getDiamondPoints(element);
      if (element.roundness) {
        const verticalRadius = getCornerRadius(Math.abs(topX - leftX), element);
        const horizontalRadius = getCornerRadius(
          Math.abs(rightY - topY),
          element
        );
        shape = generator.path(
          `M ${topX + verticalRadius} ${topY + horizontalRadius} L ${rightX - verticalRadius} ${rightY - horizontalRadius}
            C ${rightX} ${rightY}, ${rightX} ${rightY}, ${rightX - verticalRadius} ${rightY + horizontalRadius}
            L ${bottomX + verticalRadius} ${bottomY - horizontalRadius}
            C ${bottomX} ${bottomY}, ${bottomX} ${bottomY}, ${bottomX - verticalRadius} ${bottomY - horizontalRadius}
            L ${leftX + verticalRadius} ${leftY + horizontalRadius}
            C ${leftX} ${leftY}, ${leftX} ${leftY}, ${leftX + verticalRadius} ${leftY - horizontalRadius}
            L ${topX - verticalRadius} ${topY + horizontalRadius}
            C ${topX} ${topY}, ${topX} ${topY}, ${topX + verticalRadius} ${topY + horizontalRadius}`,
          generateRoughOptions(element, true, isDarkMode)
        );
      } else {
        shape = generator.polygon(
          [
            [topX, topY],
            [rightX, rightY],
            [bottomX, bottomY],
            [leftX, leftY]
          ],
          generateRoughOptions(element, false, isDarkMode)
        );
      }
      return shape;
    }
    case "ellipse": {
      const options = generateRoughOptions(element, false, isDarkMode);
      const shape = isEllipseArcElement(
        element
      ) ? generator.ellipseArc(
        element.width / 2,
        element.height / 2,
        element.width,
        element.height,
        element.arc.start,
        element.arc.sweep,
        options
      ) : generator.ellipse(
        element.width / 2,
        element.height / 2,
        element.width,
        element.height,
        options
      );
      return shape;
    }
    case "line":
    case "arrow": {
      let shape;
      const options = generateRoughOptions(element, false, isDarkMode);
      const points = element.points.length ? element.points : [pointFrom(0, 0)];
      if (isElbowArrow(element)) {
        if (!points.every(
          (point) => Math.abs(point[0]) <= 1e6 && Math.abs(point[1]) <= 1e6
        )) {
          console.error(
            `Elbow arrow with extreme point positions detected. Arrow not rendered.`,
            element.id,
            JSON.stringify(points)
          );
          shape = [];
        } else {
          shape = [
            generator.path(
              generateElbowArrowShape(points, ELBOW_ARROW_CORNER_RADIUS),
              generateRoughOptions(element, true, isDarkMode)
            )
          ];
        }
      } else if (!element.roundness) {
        if (options.fill) {
          shape = [
            generator.polygon(points, options)
          ];
        } else {
          shape = [
            generator.linearPath(points, options)
          ];
        }
      } else {
        shape = [generator.curve(points, options)];
      }
      if (element.type === "arrow") {
        const { startArrowhead = null, endArrowhead = "arrow" } = element;
        if (startArrowhead !== null) {
          const shapes = getArrowheadShapes(
            element,
            shape,
            "start",
            startArrowhead,
            generator,
            options,
            canvasBackgroundColor,
            isDarkMode
          );
          shape.push(...shapes);
        }
        if (endArrowhead !== null) {
          if (endArrowhead === void 0) {
          }
          const shapes = getArrowheadShapes(
            element,
            shape,
            "end",
            endArrowhead,
            generator,
            options,
            canvasBackgroundColor,
            isDarkMode
          );
          shape.push(...shapes);
        }
      }
      return shape;
    }
    case "freedraw": {
      const shapes = [];
      if (isPathALoop(element.points)) {
        shapes.push(
          generator.curve(getFreedrawFillCurvePoints(element), {
            ...generateRoughOptions(element, false, isDarkMode),
            stroke: "none"
          })
        );
      }
      shapes.push(getFreeDrawSvgPath(element));
      return shapes;
    }
    case "stickynote":
    case "frame":
    case "magicframe":
    case "text":
    case "image": {
      const shape = null;
      return shape;
    }
    default: {
      assertNever(
        element,
        `generateElementShape(): Unimplemented type ${element?.type}`
      );
      return null;
    }
  }
};
var ELBOW_ARROW_CORNER_RADIUS = 16;
var generateElbowArrowShape = (routePoints, radius) => {
  const isJog = (i) => {
    if (i < 2 || i > routePoints.length - 2) {
      return false;
    }
    const [a2, b2, c, d2] = routePoints.slice(i - 2, i + 2);
    return pointDistance(b2, c) < 1 && pointDistance(a2, b2) >= 1 && pointDistance(c, d2) >= 1 && (b2[0] - a2[0]) * (d2[0] - c[0]) + (b2[1] - a2[1]) * (d2[1] - c[1]) > 0;
  };
  const points = routePoints.filter((_, i) => !isJog(i) && !isJog(i + 1));
  const subpoints = [];
  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = points[i - 1];
    const next = points[i + 1];
    const point = points[i];
    const prevIsHorizontal = headingForPointIsHorizontal(point, prev);
    const nextIsHorizontal = headingForPointIsHorizontal(next, point);
    const corner = Math.min(
      radius,
      pointDistance(points[i], next) / 2,
      pointDistance(points[i], prev) / 2
    );
    if (prevIsHorizontal) {
      if (prev[0] < point[0]) {
        subpoints.push([points[i][0] - corner, points[i][1]]);
      } else {
        subpoints.push([points[i][0] + corner, points[i][1]]);
      }
    } else if (prev[1] < point[1]) {
      subpoints.push([points[i][0], points[i][1] - corner]);
    } else {
      subpoints.push([points[i][0], points[i][1] + corner]);
    }
    subpoints.push(points[i]);
    if (nextIsHorizontal) {
      if (next[0] < point[0]) {
        subpoints.push([points[i][0] - corner, points[i][1]]);
      } else {
        subpoints.push([points[i][0] + corner, points[i][1]]);
      }
    } else if (next[1] < point[1]) {
      subpoints.push([points[i][0], points[i][1] - corner]);
    } else {
      subpoints.push([points[i][0], points[i][1] + corner]);
    }
  }
  const d = [`M ${points[0][0]} ${points[0][1]}`];
  for (let i = 0; i < subpoints.length; i += 3) {
    d.push(`L ${subpoints[i][0]} ${subpoints[i][1]}`);
    d.push(
      `Q ${subpoints[i + 1][0]} ${subpoints[i + 1][1]}, ${subpoints[i + 2][0]} ${subpoints[i + 2][1]}`
    );
  }
  d.push(`L ${points[points.length - 1][0]} ${points[points.length - 1][1]}`);
  return d.join(" ");
};
var toggleLinePolygonState = (element, nextPolygonState) => {
  const updatedPoints = [...element.points];
  if (nextPolygonState) {
    if (!canBecomePolygon(element.points)) {
      return null;
    }
    const firstPoint = updatedPoints[0];
    const lastPoint = updatedPoints[updatedPoints.length - 1];
    const distance3 = Math.hypot(
      firstPoint[0] - lastPoint[0],
      firstPoint[1] - lastPoint[1]
    );
    if (distance3 > LINE_POLYGON_POINT_MERGE_DISTANCE || updatedPoints.length < 4) {
      updatedPoints.push(pointFrom(firstPoint[0], firstPoint[1]));
    } else {
      updatedPoints[updatedPoints.length - 1] = pointFrom(
        firstPoint[0],
        firstPoint[1]
      );
    }
  }
  const ret = {
    polygon: nextPolygonState,
    points: updatedPoints
  };
  return ret;
};
var getFreeDrawSvgPath = (element) => {
  return getSvgPathFromStroke(
    getFreedrawOutlinePoints(element)
  );
};
var VARIABLE_WIDTH_FREEDRAW = {
  /** Stroke size relative to `strokeWidth` for pressure-sensitive strokes. */
  SIZE_FACTOR: 4.25,
  THINNING: 0.6,
  SMOOTHING: 0.5
};
var CONSTANT_WIDTH_FREEDRAW = {
  /** Stroke size relative to `strokeWidth` for uniform (laser) strokes. */
  SIZE_FACTOR: 1.4,
  /**
   * Max deviation (px) when dropping vertices of the dense laser outline for
   * collision. Perfect-freehand outlines are already thinned by `smoothing`.
   */
  COLLISION_SIMPLIFY_TOLERANCE: 0.2
};
var getFreedrawStreamline = (element) => element.strokeOptions?.streamline ?? DEFAULT_STROKE_STREAMLINE;
var getVariableWidthFreedrawOutline = (element) => {
  const inputPoints = element.simulatePressure ? element.points : element.points.length ? element.points.map(
    ([x, y], i) => [x, y, element.pressures[i]]
  ) : [[0, 0, 0.5]];
  return ae(inputPoints, {
    simulatePressure: element.simulatePressure,
    size: element.strokeWidth * VARIABLE_WIDTH_FREEDRAW.SIZE_FACTOR,
    thinning: VARIABLE_WIDTH_FREEDRAW.THINNING,
    smoothing: VARIABLE_WIDTH_FREEDRAW.SMOOTHING,
    streamline: getFreedrawStreamline(element),
    easing: (t) => Math.sin(t * Math.PI / 2),
    // https://easings.net/#easeOutSine
    last: true
  });
};
var createLaserPointer = (element) => new LaserPointer({
  size: element.strokeWidth * CONSTANT_WIDTH_FREEDRAW.SIZE_FACTOR,
  streamline: getFreedrawStreamline(element),
  simplify: 0,
  sizeMapping: (details) => Math.max(0.1, details.pressure)
});
var getConstantWidthFreedrawOutline = (element) => {
  const laserPointer = createLaserPointer(element);
  element.points.map(([x, y]) => laserPointer.addPoint([x, y, 1]));
  return laserPointer.getStrokeOutline().map(([x, y]) => [x, y]);
};
var getFreedrawOutlinePoints = (element) => {
  return element.strokeOptions?.variability === "constant" ? getConstantWidthFreedrawOutline(element) : getVariableWidthFreedrawOutline(element);
};
var getFreedrawMaxStrokeRadius = (element) => element.strokeOptions?.variability === "constant" ? element.strokeWidth * CONSTANT_WIDTH_FREEDRAW.SIZE_FACTOR : element.strokeWidth * VARIABLE_WIDTH_FREEDRAW.SIZE_FACTOR + 3;
var med = (A2, B2) => {
  return [(A2[0] + B2[0]) / 2, (A2[1] + B2[1]) / 2];
};
var TO_FIXED_PRECISION = /(\s?[A-Z]?,?-?[0-9]*\.[0-9]{0,2})(([0-9]|e|-)*)/g;
var getSvgPathFromStroke = (points) => {
  if (!points.length) {
    return "";
  }
  const max = points.length - 1;
  return points.reduce(
    (acc, point, i, arr) => {
      if (i === max) {
        acc.push(point, med(point, arr[0]), "L", arr[0], "Z");
      } else {
        acc.push(point, med(point, arr[i + 1]));
      }
      return acc;
    },
    ["M", points[0], "Q"]
  ).join(" ").replace(TO_FIXED_PRECISION, "$1");
};

// packages/element/src/linearElementEditor.ts
init_define_import_meta_env();

// packages/element/src/arrowStacking.ts
init_define_import_meta_env();

// packages/element/src/boundText.ts
init_define_import_meta_env();
var getBoundTextElementId = (container) => {
  return container?.boundElements?.length ? container?.boundElements?.find((ele) => ele.type === "text")?.id || null : null;
};
var getBoundTextElement = (element, elementsMap) => {
  if (!element) {
    return null;
  }
  const boundTextElementId = getBoundTextElementId(element);
  if (boundTextElementId) {
    const boundTextElement = elementsMap.get(boundTextElementId) || null;
    if (boundTextElement && !isNonDeletedElement(boundTextElement)) {
      console.error(
        "[NONDELETED][INVARIANT] Bound text element `isDeleted: true` which is not expected."
      );
    }
    return boundTextElement;
  }
  return null;
};
var getContainerElement = (element, elementsMap) => {
  if (!element) {
    return null;
  }
  if (element.containerId) {
    return elementsMap.get(element.containerId) || null;
  }
  return null;
};

// packages/element/src/arrowStacking.ts
var moveArrowAboveBindable = (arrow, hoveredElement, scene) => {
  const elementsMap = scene.getNonDeletedElementsMap();
  const elements = scene.getElementsIncludingDeleted();
  const boundTextElement = getBoundTextElement(hoveredElement, elementsMap);
  const containerElement = isTextElement(hoveredElement) ? getContainerElement(hoveredElement, elementsMap) : null;
  const bindableIds = [
    hoveredElement.id,
    boundTextElement?.id,
    containerElement?.id
  ].filter((id) => !!id);
  const bindableIdx = elements.findIndex((el) => bindableIds.includes(el.id));
  const arrowIdx = elements.findIndex((el) => el.id === arrow.id);
  if (arrowIdx !== -1 && bindableIdx !== -1 && arrowIdx < bindableIdx) {
    const updatedElements = Array.from(elements);
    const arrow2 = updatedElements.splice(arrowIdx, 1)[0];
    updatedElements.splice(bindableIdx, 0, arrow2);
    scene.replaceAllElements(updatedElements);
  }
};

// packages/element/src/mutateElement.ts
init_define_import_meta_env();

// packages/element/src/elbowArrow.ts
init_define_import_meta_env();

// packages/element/src/distance.ts
init_define_import_meta_env();

// packages/element/src/textElement.ts
init_define_import_meta_env();

// packages/element/src/containerCache.ts
init_define_import_meta_env();
var originalContainerCache = {};
var updateOriginalContainerCache = (id, height) => {
  const data = originalContainerCache[id] || (originalContainerCache[id] = { height });
  data.height = height;
  return data;
};
var resetOriginalContainerCache = (id) => {
  if (originalContainerCache[id]) {
    delete originalContainerCache[id];
  }
};

// packages/element/src/stickyNote.ts
init_define_import_meta_env();

// packages/element/src/textMeasurements.ts
init_define_import_meta_env();

// packages/element/src/renderEnvironment.ts
init_define_import_meta_env();
var defaultCreateCanvas = () => {
  if (typeof document === "undefined") {
    throw new Error(
      "Excalidraw: creating a canvas needs a `document`, and this environment has none. Pass `createCanvas` in the export's `config.environment` (e.g. backed by `@napi-rs/canvas`), or, if the canvas was only needed to measure text, set a provider via `setCustomTextMetricsProvider`."
    );
  }
  return document.createElement("canvas");
};
var defaultCreateImage = () => {
  if (typeof Image === "undefined") {
    throw new Error(
      "Excalidraw: decoding an image needs a global `Image`, and this environment has none. Pass `createImage` in the export's `config.environment` (e.g. `@napi-rs/canvas`'s `Image`)."
    );
  }
  return new Image();
};
var defaultCreatePath = (svgPath2) => {
  if (typeof Path2D === "undefined") {
    throw new Error(
      "Excalidraw: rendering a freedraw element needs a `Path2D` implementation, and this environment has no global one. Pass `createPath` in the render environment (e.g. `@napi-rs/canvas`'s `Path2D`) or assign `globalThis.Path2D`."
    );
  }
  return new Path2D(svgPath2);
};
var defaultEnvironment = {
  createCanvas: defaultCreateCanvas,
  createImage: defaultCreateImage,
  createPath: defaultCreatePath
};
var getRenderEnvironment = (env) => env ?? defaultEnvironment;

// packages/element/src/textMeasurements.ts
var measureText = (text, font, lineHeight, env) => {
  const _text = text.split("\n").map((x) => x || " ").join("\n");
  const fontSize = parseFloat(font);
  const height = getTextHeight(_text, fontSize, lineHeight);
  const width = getTextWidth(_text, font, env);
  return { width, height };
};
var DUMMY_TEXT = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".toLocaleUpperCase();
var normalizeText = (text) => {
  return normalizeEOL(text).replace(/\t/g, "        ");
};
var splitIntoLines = (text) => {
  return normalizeText(text).split("\n");
};
var getLineHeightInPx = (fontSize, lineHeight) => {
  return fontSize * lineHeight;
};
var customTextMetricsProvider;
var defaultTextMetricsProviders = /* @__PURE__ */ new WeakMap();
var setCustomTextMetricsProvider = (provider) => {
  customTextMetricsProvider = provider;
};
var CanvasTextMetricsProvider = class {
  canvas;
  constructor(env) {
    this.canvas = getRenderEnvironment(env).createCanvas();
  }
  /**
   * We need to use the advance width as that's the closest thing to the browser wrapping algo, hence using it for:
   * - text wrapping
   * - wysiwyg editor (+padding)
   *
   * > The advance width is the distance between the glyph's initial pen position and the next glyph's initial pen position.
   */
  getLineWidth(text, fontString) {
    const context = this.canvas.getContext("2d");
    context.font = fontString;
    context.textRendering = TEXT_RENDERING;
    const metrics = context.measureText(text);
    const advanceWidth = metrics.width;
    if (isTestEnv()) {
      return advanceWidth * 10;
    }
    return advanceWidth;
  }
};
var getDefaultTextMetricsProvider = (env) => {
  const resolvedEnv = getRenderEnvironment(env);
  let provider = defaultTextMetricsProviders.get(resolvedEnv);
  if (!provider) {
    provider = new CanvasTextMetricsProvider(resolvedEnv);
    defaultTextMetricsProviders.set(resolvedEnv, provider);
  }
  return provider;
};
var getLineWidth = (text, font, env) => {
  const resolvedEnv = getRenderEnvironment(env);
  const provider = resolvedEnv.textMetrics ?? customTextMetricsProvider ?? getDefaultTextMetricsProvider(resolvedEnv);
  return provider.getLineWidth(text, font);
};
var getTextWidth = (text, font, env) => {
  const lines = splitIntoLines(text);
  let width = 0;
  lines.forEach((line3) => {
    width = Math.max(width, getLineWidth(line3, font, env));
  });
  return width;
};
var getTextHeight = (text, fontSize, lineHeight) => {
  const lineCount = splitIntoLines(text).length;
  return getLineHeightInPx(fontSize, lineHeight) * lineCount;
};
var charWidth = /* @__PURE__ */ (() => {
  let cachedEnv;
  let cachedCharWidth = {};
  const isCachedEnv = (resolvedEnv) => cachedEnv?.deref() === resolvedEnv;
  const selectEnv = (env) => {
    const resolvedEnv = getRenderEnvironment(env);
    if (!isCachedEnv(resolvedEnv)) {
      cachedEnv = new WeakRef(resolvedEnv);
      cachedCharWidth = {};
    }
  };
  const calculate2 = (char, font, env) => {
    selectEnv(env);
    const unicode = char.charCodeAt(0);
    if (!cachedCharWidth[font]) {
      cachedCharWidth[font] = [];
    }
    if (cachedCharWidth[font][unicode] === void 0) {
      cachedCharWidth[font][unicode] = getLineWidth(char, font, env);
    }
    return cachedCharWidth[font][unicode];
  };
  const getCache = (font, env) => isCachedEnv(getRenderEnvironment(env)) ? cachedCharWidth[font] : void 0;
  const clearCache = (font) => {
    delete cachedCharWidth[font];
  };
  return {
    calculate: calculate2,
    getCache,
    clearCache
  };
})();

// packages/element/src/textWrapping.ts
init_define_import_meta_env();
var cachedLineBreakRegex;
var cachedEmojiRegex;
var getLineBreakRegex = () => {
  if (!cachedLineBreakRegex) {
    try {
      cachedLineBreakRegex = getLineBreakRegexAdvanced();
    } catch {
      cachedLineBreakRegex = getLineBreakRegexSimple();
    }
  }
  return cachedLineBreakRegex;
};
var getEmojiRegex = () => {
  if (!cachedEmojiRegex) {
    cachedEmojiRegex = getEmojiRegexUnicode();
  }
  return cachedEmojiRegex;
};
var COMMON = {
  /**
   * Natural breaking points for any grammars.
   *
   * Hello world
   *      ↑ BREAK ALWAYS " " → ["Hello", " ", "world"]
   * Hello-world
   *       ↑ BREAK AFTER "-" → ["Hello-", "world"]
   */
  WHITESPACE: /\s/u,
  HYPHEN: /-/u,
  /**
   * Generally do not break, unless closed symbol is followed by an opening symbol.
   *
   * Also, western punctation is often used in modern Korean and expects to be treated
   * similarly to the CJK opening and closing symbols.
   *
   * Hello(한글)→ ["Hello", "(한", "글)"]
   *      ↑ BREAK BEFORE "("
   *          ↑ BREAK AFTER ")"
   */
  OPENING: /<\(\[\{/u,
  CLOSING: />\)\]\}.,:;!\?…\//u
};
var CJK = {
  /**
   * Every CJK breaks before and after, unless it's paired with an opening or closing symbol.
   *
   * Does not include every possible char used in CJK texts, such as currency, parentheses or punctuation.
   */
  CHAR: new RegExp("\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Hangul}\uFF40\uFF07\uFF3E\u3003\u3030\u3006\uFF03\uFF06\uFF0A\uFF0B\uFF0D\u30FC\uFF0F\uFF3C\uFF1D\uFF5C\uFFE4\u3012\uFFE2\uFFE3", "u"),
  /**
   * Opening and closing CJK punctuation breaks before and after all such characters (in case of many),
   * and creates pairs with neighboring characters.
   *
   * Hello た。→ ["Hello", "た。"]
   *        ↑ DON'T BREAK "た。"
   * * Hello「た」 World → ["Hello", "「た」", "World"]
   *       ↑ DON'T BREAK "「た"
   *        ↑ DON'T BREAK "た"
   *      ↑ BREAK BEFORE "「"
   *         ↑ BREAK AFTER "」"
   */
  // eslint-disable-next-line prettier/prettier
  OPENING: /（［｛〈《｟｢「『【〖〔〘〚＜〝/u,
  CLOSING: /）］｝〉》｠｣」』】〗〕〙〛＞。．，、〟‥？！：；・〜〞/u,
  /**
   * Currency symbols break before, not after
   *
   * Price￥100 → ["Price", "￥100"]
   *      ↑ BREAK BEFORE "￥"
   */
  CURRENCY: /￥￦￡￠＄/u
};
var EMOJI = {
  FLAG: new RegExp("\\p{RI}\\p{RI}", "u"),
  JOINER: new RegExp("(?:\\p{Emoji_Modifier}|\\uFE0F\\u20E3?|[\\u{E0020}-\\u{E007E}]+\\u{E007F})?", "u"),
  ZWJ: /\u200D/u,
  ANY: /[\p{Emoji}]/u,
  MOST: /[\p{Extended_Pictographic}\p{Emoji_Presentation}]/u
};
var getLineBreakRegexSimple = () => Regex.or(
  getEmojiRegex(),
  Break.On(COMMON.HYPHEN, COMMON.WHITESPACE, CJK.CHAR)
);
var getLineBreakRegexAdvanced = () => Regex.or(
  // Unicode-defined regex for (multi-codepoint) Emojis
  getEmojiRegex(),
  // Rules for whitespace and hyphen
  Break.Before(COMMON.WHITESPACE).Build(),
  Break.After(COMMON.WHITESPACE, COMMON.HYPHEN).Build(),
  // Rules for CJK (chars, symbols, currency)
  Break.Before(CJK.CHAR, CJK.CURRENCY).NotPrecededBy(COMMON.OPENING, CJK.OPENING).Build(),
  Break.After(CJK.CHAR).NotFollowedBy(COMMON.HYPHEN, COMMON.CLOSING, CJK.CLOSING).Build(),
  // Rules for opening and closing punctuation
  Break.BeforeMany(CJK.OPENING).NotPrecededBy(COMMON.OPENING).Build(),
  Break.AfterMany(CJK.CLOSING).NotFollowedBy(COMMON.CLOSING).Build(),
  Break.AfterMany(COMMON.CLOSING).FollowedBy(COMMON.OPENING).Build()
);
var getEmojiRegexUnicode = () => Regex.group(
  Regex.or(
    EMOJI.FLAG,
    Regex.and(
      EMOJI.MOST,
      EMOJI.JOINER,
      Regex.build(
        `(?:${EMOJI.ZWJ.source}(?:${EMOJI.FLAG.source}|${EMOJI.ANY.source}${EMOJI.JOINER.source}))*`
      )
    )
  )
);
var Regex = {
  /**
   * Builds a regex from a string.
   */
  build: (regex) => new RegExp(regex, "u"),
  /**
   * Joins regexes into a single string.
   */
  join: (...regexes) => regexes.map((x) => x.source).join(""),
  /**
   * Joins regexes into a single regex as with "and" operator.
   */
  and: (...regexes) => Regex.build(Regex.join(...regexes)),
  /**
   * Joins regexes into a single regex with "or" operator.
   */
  or: (...regexes) => Regex.build(regexes.map((x) => x.source).join("|")),
  /**
   * Puts regexes into a matching group.
   */
  group: (...regexes) => Regex.build(`(${Regex.join(...regexes)})`),
  /**
   * Puts regexes into a character class.
   */
  class: (...regexes) => Regex.build(`[${Regex.join(...regexes)}]`)
};
var Break = {
  /**
   * Break on the given class of characters.
   */
  On: (...regexes) => {
    const joined = Regex.join(...regexes);
    return Regex.build(`([${joined}])`);
  },
  /**
   * Break before the given class of characters.
   */
  Before: (...regexes) => {
    const joined = Regex.join(...regexes);
    const builder = () => Regex.build(`(?=[${joined}])`);
    return Break.Chain(builder);
  },
  /**
   * Break after the given class of characters.
   */
  After: (...regexes) => {
    const joined = Regex.join(...regexes);
    const builder = () => Regex.build(`(?<=[${joined}])`);
    return Break.Chain(builder);
  },
  /**
   * Break before one or multiple characters of the same class.
   */
  BeforeMany: (...regexes) => {
    const joined = Regex.join(...regexes);
    const builder = () => Regex.build(`(?<![${joined}])(?=[${joined}])`);
    return Break.Chain(builder);
  },
  /**
   * Break after one or multiple character from the same class.
   */
  AfterMany: (...regexes) => {
    const joined = Regex.join(...regexes);
    const builder = () => Regex.build(`(?<=[${joined}])(?![${joined}])`);
    return Break.Chain(builder);
  },
  /**
   * Do not break before the given class of characters.
   */
  NotBefore: (...regexes) => {
    const joined = Regex.join(...regexes);
    const builder = () => Regex.build(`(?![${joined}])`);
    return Break.Chain(builder);
  },
  /**
   * Do not break after the given class of characters.
   */
  NotAfter: (...regexes) => {
    const joined = Regex.join(...regexes);
    const builder = () => Regex.build(`(?<![${joined}])`);
    return Break.Chain(builder);
  },
  Chain: (rootBuilder) => ({
    /**
     * Build the root regex.
     */
    Build: rootBuilder,
    /**
     * Specify additional class of characters that should precede the root regex.
     */
    PreceededBy: (...regexes) => {
      const root = rootBuilder();
      const preceeded = Break.After(...regexes).Build();
      const builder = () => Regex.and(preceeded, root);
      return Break.Chain(builder);
    },
    /**
     * Specify additional class of characters that should follow the root regex.
     */
    FollowedBy: (...regexes) => {
      const root = rootBuilder();
      const followed = Break.Before(...regexes).Build();
      const builder = () => Regex.and(root, followed);
      return Break.Chain(builder);
    },
    /**
     * Specify additional class of characters that should not precede the root regex.
     */
    NotPrecededBy: (...regexes) => {
      const root = rootBuilder();
      const notPreceeded = Break.NotAfter(...regexes).Build();
      const builder = () => Regex.and(notPreceeded, root);
      return Break.Chain(builder);
    },
    /**
     * Specify additional class of characters that should not follow the root regex.
     */
    NotFollowedBy: (...regexes) => {
      const root = rootBuilder();
      const notFollowed = Break.NotBefore(...regexes).Build();
      const builder = () => Regex.and(root, notFollowed);
      return Break.Chain(builder);
    }
  })
};
var parseTokens = (line3) => {
  const breakLineRegex = getLineBreakRegex();
  return line3.normalize("NFC").split(breakLineRegex).filter(Boolean);
};
var wrapText = (text, font, maxWidth, env) => {
  return getWrappedTextLines(text, font, maxWidth, env).map((line3) => line3.text).join("\n");
};
var getHardLineBreaks = (text) => {
  let offset = 0;
  return text.split("\n").map((line3) => {
    const start = offset;
    const end = start + line3.length;
    offset = end + 1;
    return {
      text: line3,
      start,
      end
    };
  });
};
var getWrappedTextLines = (text, font, maxWidth, env) => {
  if (!Number.isFinite(maxWidth) || maxWidth < 0) {
    return getHardLineBreaks(text);
  }
  const lines = [];
  let offset = 0;
  for (const originalLine of text.split("\n")) {
    const originalLineWidth = getLineWidth(originalLine, font, env);
    if (originalLineWidth <= maxWidth) {
      lines.push({
        text: originalLine,
        start: offset,
        end: offset + originalLine.length
      });
    } else {
      lines.push(...wrapLine(originalLine, font, maxWidth, offset, env));
    }
    offset += originalLine.length + 1;
  }
  return lines;
};
var wrapLine = (line3, font, maxWidth, lineStart, env) => {
  const lines = [];
  const tokens = parseTokens(line3);
  let currentLine = "";
  let currentLineStart = lineStart;
  let currentLineEnd = lineStart;
  let currentLineWidth = 0;
  let tokenOffset = lineStart;
  let tokenIndex = 0;
  while (tokenIndex < tokens.length) {
    const token = tokens[tokenIndex];
    const tokenStart = tokenOffset;
    const tokenEnd = tokenStart + token.length;
    const testLine = currentLine + token;
    const isWhitespace = /\s/.test(token);
    let testLineWidth = isSingleCharacter(token) ? currentLineWidth + charWidth.calculate(token, font, env) : getLineWidth(testLine, font, env);
    if (currentLine && !isWhitespace && testLineWidth > maxWidth && isSingleCharacter(token)) {
      testLineWidth = getLineWidth(testLine, font, env);
    }
    if (isWhitespace || testLineWidth <= maxWidth) {
      if (!currentLine) {
        currentLineStart = tokenStart;
      }
      currentLine = testLine;
      currentLineEnd = tokenEnd;
      currentLineWidth = testLineWidth;
      tokenOffset = tokenEnd;
      tokenIndex++;
      continue;
    }
    if (!currentLine) {
      const wrappedWord = wrapWord(token, font, maxWidth, tokenStart, env);
      const trailingLine = wrappedWord[wrappedWord.length - 1] ?? {
        text: "",
        start: tokenStart,
        end: tokenStart
      };
      const precedingLines = wrappedWord.slice(0, -1);
      lines.push(...precedingLines);
      currentLine = trailingLine.text;
      currentLineStart = trailingLine.start;
      currentLineEnd = trailingLine.end;
      currentLineWidth = getLineWidth(trailingLine.text, font, env);
      tokenOffset = tokenEnd;
      tokenIndex++;
    } else {
      lines.push(
        trimLineEndAtSoftBreak(currentLine, currentLineStart, currentLineEnd)
      );
      currentLine = "";
      currentLineStart = tokenStart;
      currentLineEnd = tokenStart;
      currentLineWidth = 0;
    }
  }
  if (currentLine) {
    const trailingLine = trimLine(
      currentLine,
      currentLineStart,
      currentLineEnd,
      font,
      maxWidth,
      env
    );
    lines.push(trailingLine);
  }
  return lines;
};
var wrapWord = (word, font, maxWidth, wordStart, env) => {
  if (getEmojiRegex().test(word)) {
    return [
      {
        text: word,
        start: wordStart,
        end: wordStart + word.length
      }
    ];
  }
  satisfiesWordInvariant(word);
  const lines = [];
  const chars = Array.from(word);
  let currentLine = "";
  let currentLineStart = wordStart;
  let currentLineEnd = wordStart;
  let currentLineWidth = 0;
  let offset = wordStart;
  for (const char of chars) {
    const charStart = offset;
    const charEnd = charStart + char.length;
    const _charWidth = charWidth.calculate(char, font, env);
    let testLineWidth = currentLineWidth + _charWidth;
    if (currentLine && testLineWidth > maxWidth) {
      testLineWidth = getLineWidth(currentLine + char, font, env);
    }
    if (testLineWidth <= maxWidth) {
      if (!currentLine) {
        currentLineStart = charStart;
      }
      currentLine = currentLine + char;
      currentLineEnd = charEnd;
      currentLineWidth = testLineWidth;
      offset = charEnd;
      continue;
    }
    if (currentLine) {
      lines.push({
        text: currentLine,
        start: currentLineStart,
        end: currentLineEnd
      });
    }
    currentLine = char;
    currentLineStart = charStart;
    currentLineEnd = charEnd;
    currentLineWidth = _charWidth;
    offset = charEnd;
  }
  if (currentLine) {
    lines.push({
      text: currentLine,
      start: currentLineStart,
      end: currentLineEnd
    });
  }
  return lines;
};
var trimLine = (line3, start, end, font, maxWidth, env) => {
  const shouldTrimWhitespaces = getLineWidth(line3, font, env) > maxWidth;
  if (!shouldTrimWhitespaces) {
    return {
      text: line3,
      start,
      end
    };
  }
  const splitIndex = Math.max(1, line3.trimEnd().length);
  let trimmedLine = line3.slice(0, splitIndex);
  const whitespaces = line3.slice(splitIndex);
  let trimmedLineWidth = getLineWidth(trimmedLine, font, env);
  for (const whitespace of Array.from(whitespaces)) {
    const _charWidth = charWidth.calculate(whitespace, font, env);
    const testLineWidth = trimmedLineWidth + _charWidth;
    if (testLineWidth > maxWidth) {
      break;
    }
    trimmedLine = trimmedLine + whitespace;
    trimmedLineWidth = testLineWidth;
  }
  return {
    text: trimmedLine,
    start,
    end: end - (line3.length - trimmedLine.length)
  };
};
var trimLineEndAtSoftBreak = (line3, start, end) => {
  const trimmedLine = line3.trimEnd();
  return {
    text: trimmedLine,
    start,
    end: end - (line3.length - trimmedLine.length)
  };
};
var isSingleCharacter = (maybeSingleCharacter) => {
  return maybeSingleCharacter.codePointAt(0) !== void 0 && maybeSingleCharacter.codePointAt(1) === void 0;
};
var satisfiesWordInvariant = (word) => {
  if (isTestEnv() || isDevEnv()) {
    if (/\s/.test(word)) {
      throw new Error("Word should not contain any whitespaces!");
    }
  }
};

// packages/element/src/stickyNote.ts
var STICKY_NOTE_CORNER_RADIUS_RATIO = 0.04;
var STICKY_NOTE_MAX_CORNER_RADIUS = 16;
var normalizeStickyNoteStrokeColor = (strokeColor) => {
  return !strokeColor || isTransparent(strokeColor) ? DEFAULT_ELEMENT_PROPS.strokeColor : strokeColor;
};
var normalizeStickyNoteBackgroundColor = (backgroundColor) => {
  return !backgroundColor || isTransparent(backgroundColor) ? DEFAULT_STICKY_NOTE_BG : backgroundColor;
};
var getStickyNoteCornerRadius = (element) => {
  if (!element.roundness) {
    return 0;
  }
  return Math.min(
    Math.min(element.width, element.height) * STICKY_NOTE_CORNER_RADIUS_RATIO,
    STICKY_NOTE_MAX_CORNER_RADIUS
  );
};
var normalizeStickyNoteFontSize = (fontSize) => {
  if (!Number.isFinite(fontSize)) {
    return STICKY_NOTE_FALLBACK_FONT_SIZE;
  }
  return Math.min(STICKY_NOTE_MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, fontSize));
};
var NO_ELEMENTS = /* @__PURE__ */ new Map();
var getStickyNoteBaseWidth = (container) => {
  return Math.max(container.width, STICKY_NOTE_MIN_SIZE);
};
var fitStickyNoteFont = (fit, {
  baseFontSize,
  fontSizeMin,
  maxWidth,
  maxHeight,
  warmStart
}) => {
  const steps = Math.max(
    0,
    Math.ceil((baseFontSize - fontSizeMin) / STICKY_NOTE_FONT_STEP)
  );
  const sizeAt = (index) => index >= steps ? fontSizeMin : baseFontSize - index * STICKY_NOTE_FONT_STEP;
  const fits = /* @__PURE__ */ new Map();
  const at = (index) => {
    let result = fits.get(index);
    if (!result) {
      result = fit(sizeAt(index));
      fits.set(index, result);
    }
    return result;
  };
  const doesFit = (index) => {
    const result = at(index);
    return result.width <= maxWidth && result.height <= maxHeight;
  };
  if (steps === 0) {
    return at(0);
  }
  const warm = clamp(
    Math.round((baseFontSize - warmStart) / STICKY_NOTE_FONT_STEP),
    0,
    steps
  );
  let lo;
  let hi;
  if (doesFit(warm)) {
    if (warm === 0 || !doesFit(warm - 1)) {
      return at(warm);
    }
    lo = 0;
    hi = warm - 1;
  } else {
    if (warm === steps) {
      return at(steps);
    }
    lo = warm + 1;
    hi = steps;
  }
  while (lo < hi) {
    const mid = lo + hi >> 1;
    if (doesFit(mid)) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }
  return at(lo);
};
var getStickyNoteLayout = (container, textElement, opts = {}) => {
  const baseWidth = getStickyNoteBaseWidth(container);
  const baseHeight = Math.max(
    opts.baseHeight ?? (container.baseHeight || container.height),
    STICKY_NOTE_MIN_SIZE
  );
  const anchor = opts.anchor ?? "top";
  const { renderEnvironment } = opts;
  if (!textElement) {
    return {
      container: {
        ...getPositionAfterHeightChange(container, baseHeight, anchor),
        width: baseWidth,
        height: baseHeight,
        baseHeight
      },
      text: null
    };
  }
  const originalText = opts.originalText ?? textElement.originalText;
  const baseFontSize = normalizeStickyNoteFontSize(
    opts.baseFontSize ?? textElement.baseFontSize ?? textElement.fontSize
  );
  const fontSizeMin = Math.min(STICKY_NOTE_MIN_FONT_SIZE, baseFontSize);
  const maxWidth = Math.max(baseWidth - STICKY_NOTE_PADDING * 2, 1);
  const maxHeight = Math.max(baseHeight - STICKY_NOTE_BODY_INSET_Y, 0);
  const { fontFamily, lineHeight } = textElement;
  const fit = (fontSize) => {
    const font = getFontString({ fontFamily, fontSize });
    const text = wrapText(originalText, font, maxWidth, renderEnvironment);
    return {
      text,
      fontSize,
      ...measureText(text, font, lineHeight, renderEnvironment)
    };
  };
  const isBlank = !originalText.trim();
  const fitted = isBlank ? {
    text: "",
    fontSize: baseFontSize,
    ...measureText(
      "",
      getFontString({ fontFamily, fontSize: baseFontSize }),
      lineHeight,
      renderEnvironment
    )
  } : fitStickyNoteFont(fit, {
    baseFontSize,
    fontSizeMin,
    maxWidth,
    maxHeight,
    warmStart: textElement.fontSize
  });
  const height = isBlank ? baseHeight : Math.max(baseHeight, fitted.height + STICKY_NOTE_BODY_INSET_Y);
  const nextContainer = {
    ...getPositionAfterHeightChange(container, height, anchor),
    width: baseWidth,
    height,
    baseHeight
  };
  const { x, y } = computeBoundTextPosition(
    { ...container, ...nextContainer },
    {
      ...textElement,
      text: fitted.text,
      fontSize: fitted.fontSize,
      width: fitted.width,
      height: fitted.height
    },
    NO_ELEMENTS
  );
  return {
    container: nextContainer,
    text: {
      text: fitted.text,
      fontSize: fitted.fontSize,
      baseFontSize,
      width: fitted.width,
      height: fitted.height,
      x,
      y,
      angle: container.angle
    }
  };
};
var updateStickyNoteLayout = (container, scene, {
  text,
  bindings,
  ...layoutOpts
} = {}) => {
  const elementsMap = scene.getNonDeletedElementsMap();
  const textElement = text === void 0 ? getBoundTextElement(container, elementsMap) : text;
  const layout = getStickyNoteLayout(container, textElement, layoutOpts);
  scene.mutateElement(container, layout.container);
  if (textElement && layout.text) {
    scene.mutateElement(textElement, layout.text);
  }
  if (bindings !== false && !container.isDeleted) {
    updateBoundElements(container, scene, {
      ...bindings,
      renderEnvironment: layoutOpts.renderEnvironment
    });
  }
  return layout;
};

// packages/element/src/textElement.ts
var ELLIPSE_ARC_LABEL_GAP = 8;
var ELLIPSE_ARC_LABEL_SIDE_ANGLE = Math.PI / 16;
var redrawTextBoundingBox = (textElement, container, scene, renderEnvironment) => {
  const elementsMap = scene.getNonDeletedElementsMap();
  if (container && isStickyNoteElement(container)) {
    updateStickyNoteLayout(container, scene, {
      text: textElement,
      renderEnvironment
    });
    return;
  }
  let maxWidth = void 0;
  if (!isProdEnv()) {
    invariant(
      !container || !isArrowElement(container) || textElement.angle === 0,
      "text element angle must be 0 if bound to arrow container"
    );
  }
  const boundTextUpdates = {
    x: textElement.x,
    y: textElement.y,
    text: textElement.text,
    width: textElement.width,
    height: textElement.height,
    angle: container ? getBoundTextAngle(container) : textElement.angle
  };
  boundTextUpdates.text = textElement.text;
  if (container || !textElement.autoResize) {
    maxWidth = container ? getBoundTextMaxWidth(container, textElement) : textElement.width;
    boundTextUpdates.text = wrapText(
      textElement.originalText,
      getFontString(textElement),
      maxWidth,
      renderEnvironment
    );
  }
  const metrics = measureText(
    boundTextUpdates.text,
    getFontString(textElement),
    textElement.lineHeight,
    renderEnvironment
  );
  if (textElement.autoResize) {
    boundTextUpdates.width = metrics.width;
  }
  boundTextUpdates.height = metrics.height;
  if (container) {
    const maxContainerHeight = getBoundTextMaxHeight(
      container,
      textElement
    );
    const maxContainerWidth = getBoundTextMaxWidth(container, textElement);
    if (containerGrowsWithBoundText(container) && metrics.height > maxContainerHeight) {
      const nextHeight = computeContainerDimensionForBoundText(
        metrics.height,
        container.type
      );
      scene.mutateElement(container, { height: nextHeight });
      updateOriginalContainerCache(container.id, nextHeight);
    }
    if (!isEllipseArcElement(container) && metrics.width > maxContainerWidth) {
      const nextWidth = computeContainerDimensionForBoundText(
        metrics.width,
        container.type
      );
      scene.mutateElement(container, { width: nextWidth });
    }
    const updatedTextElement = {
      ...textElement,
      ...boundTextUpdates
    };
    const { x, y } = computeBoundTextPosition(
      container,
      updatedTextElement,
      elementsMap
    );
    boundTextUpdates.x = x;
    boundTextUpdates.y = y;
  }
  scene.mutateElement(textElement, boundTextUpdates);
};
var handleBindTextResize = (container, scene, transformHandleType, shouldMaintainAspectRatio = false, shouldResizeFromCenter = false, flipByY = false, renderEnvironment) => {
  if (isStickyNoteElement(container)) {
    updateStickyNoteLayout(container, scene, {
      bindings: false,
      renderEnvironment
    });
    return;
  }
  const elementsMap = scene.getNonDeletedElementsMap();
  const boundTextElementId = getBoundTextElementId(container);
  if (!boundTextElementId) {
    return;
  }
  resetOriginalContainerCache(container.id);
  const textElement = getBoundTextElement(container, elementsMap);
  if (textElement && textElement.text) {
    if (!container) {
      return;
    }
    let text = textElement.text;
    let nextHeight = textElement.height;
    let nextWidth = textElement.width;
    const maxWidth = getBoundTextMaxWidth(container, textElement);
    const maxHeight = getBoundTextMaxHeight(container, textElement);
    let containerHeight = container.height;
    if (shouldMaintainAspectRatio || transformHandleType !== "n" && transformHandleType !== "s") {
      if (text) {
        text = wrapText(
          textElement.originalText,
          getFontString(textElement),
          maxWidth,
          renderEnvironment
        );
      }
      const metrics = measureText(
        text,
        getFontString(textElement),
        textElement.lineHeight,
        renderEnvironment
      );
      nextHeight = metrics.height;
      nextWidth = metrics.width;
    }
    if (containerGrowsWithBoundText(container) && nextHeight > maxHeight) {
      containerHeight = computeContainerDimensionForBoundText(
        nextHeight,
        container.type
      );
      const shouldResizeFromTop = (transformHandleType === "n" || transformHandleType === "ne" || transformHandleType === "nw") !== flipByY;
      scene.mutateElement(container, {
        height: containerHeight,
        ...getPositionAfterHeightChange(
          container,
          containerHeight,
          shouldResizeFromCenter ? "center" : shouldResizeFromTop ? "bottom" : "top"
        )
      });
    }
    scene.mutateElement(textElement, {
      text,
      width: nextWidth,
      height: nextHeight
    });
    if (!isArrowElement(container)) {
      scene.mutateElement(
        textElement,
        computeBoundTextPosition(container, textElement, elementsMap)
      );
    }
  }
};
var computeBoundTextPosition = (container, boundTextElement, elementsMap) => {
  if (isArrowElement(container)) {
    return LinearElementEditor.getBoundTextElementPosition(
      container,
      boundTextElement,
      elementsMap
    );
  }
  if (isEllipseArcElement(container)) {
    return computeEllipseArcLabelPosition(container, boundTextElement);
  }
  const containerCoords = getContainerCoords(container);
  const maxContainerHeight = getBoundTextMaxHeight(container, boundTextElement);
  const maxContainerWidth = getBoundTextMaxWidth(container, boundTextElement);
  let x;
  let y;
  if (boundTextElement.verticalAlign === VERTICAL_ALIGN.TOP) {
    y = containerCoords.y;
  } else if (boundTextElement.verticalAlign === VERTICAL_ALIGN.BOTTOM) {
    y = containerCoords.y + (maxContainerHeight - boundTextElement.height);
  } else if (isStickyNoteElement(container)) {
    const paddedHeight = container.height - STICKY_NOTE_PADDING * 2;
    y = containerCoords.y + Math.min(
      (paddedHeight - boundTextElement.height) / 2,
      maxContainerHeight - boundTextElement.height
    );
  } else {
    y = containerCoords.y + (maxContainerHeight / 2 - boundTextElement.height / 2);
  }
  if (boundTextElement.textAlign === TEXT_ALIGN.LEFT) {
    x = containerCoords.x;
  } else if (boundTextElement.textAlign === TEXT_ALIGN.RIGHT) {
    x = containerCoords.x + (maxContainerWidth - boundTextElement.width);
  } else {
    x = containerCoords.x + (maxContainerWidth / 2 - boundTextElement.width / 2);
  }
  const angle2 = container.angle ?? 0;
  if (angle2 !== 0) {
    const contentCenter = isStickyNoteElement(container) ? pointFrom(
      container.x + container.width / 2,
      container.y + container.height / 2
    ) : pointFrom(
      containerCoords.x + maxContainerWidth / 2,
      containerCoords.y + maxContainerHeight / 2
    );
    const textCenter = pointFrom(
      x + boundTextElement.width / 2,
      y + boundTextElement.height / 2
    );
    const [rx, ry] = pointRotateRads(textCenter, contentCenter, angle2);
    return {
      x: rx - boundTextElement.width / 2,
      y: ry - boundTextElement.height / 2
    };
  }
  return { x, y };
};
var computeEllipseArcLabelPosition = (container, boundTextElement) => {
  const { start, sweep } = container.arc;
  const { width, height } = boundTextElement;
  const middle = start + sweep / 2;
  const rx = container.width / 2;
  const ry = container.height / 2;
  const origin = pointFrom(0, 0);
  const [lineX, lineY] = pointRotateRads(
    rx || ry ? pointFrom(rx * Math.cos(middle), ry * Math.sin(middle)) : pointFrom(Math.cos(middle), Math.sin(middle)),
    origin,
    container.angle
  );
  const lineLength2 = Math.hypot(lineX, lineY);
  const directionX = lineX / lineLength2;
  const directionY = lineY / lineLength2;
  const fromVertical = Math.atan2(Math.abs(directionX), Math.abs(directionY));
  const offsetX = Math.sign(directionX) * width / 2 * Math.min(1, fromVertical / ELLIPSE_ARC_LABEL_SIDE_ANGLE);
  const overlapsEllipse = (distance3) => {
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ].map(([horizontal, vertical]) => {
      const [x, y] = pointRotateRads(
        pointFrom(
          directionX * distance3 + offsetX + horizontal * width / 2,
          directionY * distance3 + vertical * height / 2
        ),
        origin,
        -container.angle
      );
      return pointFrom(
        x / (rx + ELLIPSE_ARC_LABEL_GAP),
        y / (ry + ELLIPSE_ARC_LABEL_GAP)
      );
    });
    return polygonIncludesPoint(origin, polygonFromPoints(corners)) || corners.some(
      (corner, index) => distanceToLineSegment(
        origin,
        lineSegment(corner, corners[(index + 1) % corners.length])
      ) < 1
    );
  };
  let overlapping = 0;
  let clear = rx + ry + ELLIPSE_ARC_LABEL_GAP + width + height;
  for (let step = 0; step < 32; step++) {
    const distance3 = (overlapping + clear) / 2;
    if (overlapsEllipse(distance3)) {
      overlapping = distance3;
    } else {
      clear = distance3;
    }
  }
  return {
    x: container.x + rx + directionX * clear + offsetX - width / 2,
    y: container.y + ry + directionY * clear - height / 2
  };
};
var getContainerCoords = (container) => {
  const padding = isStickyNoteElement(container) ? STICKY_NOTE_PADDING : BOUND_TEXT_PADDING;
  let offsetX = padding;
  let offsetY = padding;
  if (container.type === "ellipse") {
    offsetX += container.width / 2 * (1 - Math.sqrt(2) / 2);
    offsetY += container.height / 2 * (1 - Math.sqrt(2) / 2);
  }
  if (container.type === "diamond") {
    offsetX += container.width / 4;
    offsetY += container.height / 4;
  }
  return {
    x: container.x + offsetX,
    y: container.y + offsetY
  };
};
var containerGrowsWithBoundText = (container) => !isArrowElement(container) && !isEllipseArcElement(container);
var getBoundTextAngle = (container) => isArrowElement(container) || isEllipseArcElement(container) ? 0 : container.angle;
var getTextElementWithAccuratePosition = (textElement, elementsMap) => {
  if (!textElement.containerId) {
    return textElement;
  }
  const container = elementsMap.get(textElement.containerId);
  if (!container || !isArrowElement(container)) {
    return textElement;
  }
  const { x, y } = LinearElementEditor.getBoundTextElementPosition(
    container,
    textElement,
    elementsMap
  );
  if (textElement.x === x && textElement.y === y) {
    return textElement;
  }
  return {
    ...textElement,
    x,
    y
  };
};
var computeContainerDimensionForBoundText = (dimension, containerType) => {
  dimension = Math.ceil(dimension);
  const padding = BOUND_TEXT_PADDING * 2;
  if (containerType === "ellipse") {
    return Math.round((dimension + padding) / Math.sqrt(2) * 2);
  }
  if (containerType === "arrow") {
    return dimension + padding * 8;
  }
  if (containerType === "diamond") {
    return 2 * (dimension + padding);
  }
  return dimension + padding;
};
var getBoundTextMaxWidth = (container, boundTextElement) => {
  const { width } = container;
  if (isArrowElement(container)) {
    const minWidth = (boundTextElement?.fontSize ?? DEFAULT_FONT_SIZE) * ARROW_LABEL_FONT_SIZE_TO_MIN_WIDTH_RATIO;
    return Math.max(ARROW_LABEL_WIDTH_FRACTION * width, minWidth);
  }
  if (container.type === "ellipse") {
    const inscribedWidth = Math.round(width / 2 * Math.sqrt(2)) - BOUND_TEXT_PADDING * 2;
    if (isEllipseArcElement(container)) {
      return Math.max(
        inscribedWidth,
        (boundTextElement?.fontSize ?? DEFAULT_FONT_SIZE) * ARROW_LABEL_FONT_SIZE_TO_MIN_WIDTH_RATIO
      );
    }
    return inscribedWidth;
  }
  if (container.type === "diamond") {
    return Math.round(width / 2) - BOUND_TEXT_PADDING * 2;
  }
  return width - (isStickyNoteElement(container) ? STICKY_NOTE_PADDING : BOUND_TEXT_PADDING) * 2;
};
var getBoundTextMaxHeight = (container, boundTextElement) => {
  const { height } = container;
  if (isStickyNoteElement(container)) {
    return Math.max(0, height - STICKY_NOTE_BODY_INSET_Y);
  }
  if (isArrowElement(container)) {
    const containerHeight = height - BOUND_TEXT_PADDING * 8 * 2;
    if (containerHeight <= 0) {
      return boundTextElement.height;
    }
    return height;
  }
  if (isEllipseArcElement(container)) {
    return boundTextElement.height;
  }
  if (container.type === "ellipse") {
    return Math.round(height / 2 * Math.sqrt(2)) - BOUND_TEXT_PADDING * 2;
  }
  if (container.type === "diamond") {
    return Math.round(height / 2) - BOUND_TEXT_PADDING * 2;
  }
  return height - BOUND_TEXT_PADDING * 2;
};
var DEFAULT_BOUND_TEXT_LABEL_POSITION = 0.5;

// packages/element/src/distance.ts
var distanceToElement = (element, elementsMap, p) => {
  switch (element.type) {
    case "text":
      return distanceToRectanguloidElement(
        getTextElementWithAccuratePosition(element, elementsMap),
        elementsMap,
        p
      );
    case "selection":
    case "rectangle":
    case "stickynote":
    case "image":
    case "iframe":
    case "embeddable":
    case "frame":
    case "magicframe":
      return distanceToRectanguloidElement(element, elementsMap, p);
    case "diamond":
      return distanceToDiamondElement(element, elementsMap, p);
    case "ellipse":
      return isEllipseArcElement(element) ? distanceToOutline(
        element,
        elementsMap,
        deconstructEllipseArcElement(element),
        p
      ) : distanceToEllipseElement(element, elementsMap, p);
    case "line":
    case "arrow":
      return distanceToLinearOrFreeDraElement(element, elementsMap, p);
    case "freedraw":
      return distanceToFreeDrawElement(element, elementsMap, p);
  }
};
var distanceToRectanguloidElement = (element, elementsMap, p) => {
  const center = elementCenterPoint(element, elementsMap);
  const rotatedPoint = pointRotateRads(p, center, -element.angle);
  const [sides, corners] = deconstructRectanguloidElement(element);
  return Math.min(
    ...sides.map((s) => distanceToLineSegment(rotatedPoint, s)),
    ...corners.map((a2) => curvePointDistance(a2, rotatedPoint))
  );
};
var distanceToDiamondElement = (element, elementsMap, p) => distanceToOutline(
  element,
  elementsMap,
  deconstructDiamondElement(element),
  p
);
var distanceToOutline = (element, elementsMap, [lines, curves], p) => {
  const center = elementCenterPoint(element, elementsMap);
  const rotatedPoint = pointRotateRads(p, center, -element.angle);
  return Math.min(
    ...lines.map((s) => distanceToLineSegment(rotatedPoint, s)),
    ...curves.map((a2) => curvePointDistance(a2, rotatedPoint))
  );
};
var distanceToEllipseElement = (element, elementsMap, p) => {
  const center = elementCenterPoint(element, elementsMap);
  return ellipseDistanceFromPoint(
    // Instead of rotating the ellipse, rotate the point to the inverse angle
    pointRotateRads(p, center, -element.angle),
    ellipse(center, element.width / 2, element.height / 2)
  );
};
var distanceToLinearOrFreeDraElement = (element, elementsMap, p) => {
  const [lines, curves] = deconstructLinearOrFreeDrawElement(
    element,
    elementsMap
  );
  return Math.min(
    ...lines.map((s) => distanceToLineSegment(p, s)),
    ...curves.map((a2) => curvePointDistance(a2, p))
  );
};
var distanceToFreeDrawElement = (element, elementsMap, p) => {
  const [lines] = deconstructLinearOrFreeDrawElement(element, elementsMap);
  if (lines.length === 0) {
    return Infinity;
  }
  const polygon3 = lines.map((line3) => line3[0]);
  if (polygonIncludesPointNonZero(p, polygon3)) {
    return 0;
  }
  return Math.min(...lines.map((s) => distanceToLineSegment(p, s)));
};

// packages/element/src/elbowArrow.ts
var DEDUP_TRESHOLD = 1;
var BASE_PADDING = 40;
var handleSegmentRenormalization = (arrow, elementsMap) => {
  const nextFixedSegments = arrow.fixedSegments ? arrow.fixedSegments.slice() : null;
  if (nextFixedSegments) {
    const _nextPoints = [];
    arrow.points.map((p) => pointFrom(arrow.x + p[0], arrow.y + p[1])).forEach((p, i, points) => {
      if (i < 2) {
        return _nextPoints.push(p);
      }
      const currentSegmentIsHorizontal = headingForPoint(p, points[i - 1]);
      const prevSegmentIsHorizontal = headingForPoint(
        points[i - 1],
        points[i - 2]
      );
      if (
        // Check if previous two points are on the same line
        compareHeading(currentSegmentIsHorizontal, prevSegmentIsHorizontal)
      ) {
        const prevSegmentIdx = nextFixedSegments?.findIndex(
          (segment) => segment.index === i - 1
        ) ?? -1;
        const segmentIdx = nextFixedSegments?.findIndex((segment) => segment.index === i) ?? -1;
        if (segmentIdx !== -1) {
          nextFixedSegments[segmentIdx].start = pointFrom(
            points[i - 2][0] - arrow.x,
            points[i - 2][1] - arrow.y
          );
        }
        if (prevSegmentIdx !== -1) {
          nextFixedSegments.splice(prevSegmentIdx, 1);
        }
        _nextPoints.splice(-1, 1);
        nextFixedSegments.forEach((segment) => {
          if (segment.index > i - 1) {
            segment.index -= 1;
          }
        });
      }
      return _nextPoints.push(p);
    });
    const nextPoints = [];
    _nextPoints.forEach((p, i, points) => {
      if (i < 3) {
        return nextPoints.push(p);
      }
      if (
        // Remove segments that are too short
        pointDistance(points[i - 2], points[i - 1]) < DEDUP_TRESHOLD
      ) {
        const prevPrevSegmentIdx = nextFixedSegments?.findIndex((segment) => segment.index === i - 2) ?? -1;
        const prevSegmentIdx = nextFixedSegments?.findIndex((segment) => segment.index === i - 1) ?? -1;
        if (prevSegmentIdx !== -1) {
          nextFixedSegments.splice(prevSegmentIdx, 1);
        }
        if (prevPrevSegmentIdx !== -1) {
          nextFixedSegments.splice(prevPrevSegmentIdx, 1);
        }
        nextPoints.splice(-2, 2);
        nextFixedSegments.forEach((segment) => {
          if (segment.index > i - 2) {
            segment.index -= 2;
          }
        });
        const isHorizontal = headingForPointIsHorizontal(p, points[i - 1]);
        return nextPoints.push(
          pointFrom(
            !isHorizontal ? points[i - 2][0] : p[0],
            isHorizontal ? points[i - 2][1] : p[1]
          )
        );
      }
      nextPoints.push(p);
    });
    const filteredNextFixedSegments = nextFixedSegments.filter(
      (segment) => segment.index !== 1 && segment.index !== nextPoints.length - 1
    );
    if (filteredNextFixedSegments.length === 0) {
      return normalizeArrowElementUpdate(
        getElbowArrowRoute(
          arrow,
          getElbowArrowData(
            arrow,
            elementsMap,
            nextPoints.map(
              (p) => pointFrom(p[0] - arrow.x, p[1] - arrow.y)
            )
          ),
          elementsMap
        ),
        filteredNextFixedSegments,
        null,
        null
      );
    }
    isDevEnv() && invariant(
      validateElbowPoints(nextPoints),
      "Invalid elbow points with fixed segments"
    );
    return normalizeArrowElementUpdate(
      nextPoints,
      filteredNextFixedSegments,
      arrow.startIsSpecial,
      arrow.endIsSpecial
    );
  }
  return {
    x: arrow.x,
    y: arrow.y,
    points: arrow.points,
    fixedSegments: arrow.fixedSegments,
    startIsSpecial: arrow.startIsSpecial,
    endIsSpecial: arrow.endIsSpecial
  };
};
var handleSegmentRelease = (arrow, fixedSegments, elementsMap) => {
  const newFixedSegmentIndices = fixedSegments.map((segment) => segment.index);
  const oldFixedSegmentIndices = arrow.fixedSegments?.map((segment) => segment.index) ?? [];
  const deletedSegmentIdx = oldFixedSegmentIndices.findIndex(
    (idx) => !newFixedSegmentIndices.includes(idx)
  );
  if (deletedSegmentIdx === -1 || !arrow.fixedSegments?.[deletedSegmentIdx]) {
    return {
      points: arrow.points
    };
  }
  const deletedIdx = arrow.fixedSegments[deletedSegmentIdx].index;
  const prevSegment = arrow.fixedSegments[deletedSegmentIdx - 1];
  const nextSegment = arrow.fixedSegments[deletedSegmentIdx + 1];
  const x = arrow.x + (prevSegment ? prevSegment.end[0] : 0);
  const y = arrow.y + (prevSegment ? prevSegment.end[1] : 0);
  const startBinding = prevSegment ? null : arrow.startBinding;
  const endBinding = nextSegment ? null : arrow.endBinding;
  const elbowArrowData = getElbowArrowData(
    {
      x,
      y,
      startBinding,
      endBinding,
      startArrowhead: null,
      endArrowhead: null,
      points: arrow.points
    },
    elementsMap,
    [
      pointFrom(0, 0),
      pointFrom(
        arrow.x + (nextSegment?.start[0] ?? arrow.points[arrow.points.length - 1][0]) - x,
        arrow.y + (nextSegment?.start[1] ?? arrow.points[arrow.points.length - 1][1]) - y
      )
    ],
    { isDragging: false }
  );
  const { points: restoredPoints } = normalizeArrowElementUpdate(
    getElbowArrowRoute(arrow, elbowArrowData, elementsMap),
    fixedSegments,
    null,
    null
  );
  if (!restoredPoints || restoredPoints.length < 2) {
    throw new Error(
      "Property 'points' is required in the update returned by normalizeArrowElementUpdate()"
    );
  }
  const nextPoints = [];
  if (prevSegment) {
    for (let i = 0; i < prevSegment.index; i++) {
      nextPoints.push(
        pointFrom(
          arrow.x + arrow.points[i][0],
          arrow.y + arrow.points[i][1]
        )
      );
    }
  }
  restoredPoints.forEach((p) => {
    nextPoints.push(
      pointFrom(
        arrow.x + (prevSegment ? prevSegment.end[0] : 0) + p[0],
        arrow.y + (prevSegment ? prevSegment.end[1] : 0) + p[1]
      )
    );
  });
  if (nextSegment) {
    for (let i = nextSegment.index; i < arrow.points.length; i++) {
      nextPoints.push(
        pointFrom(
          arrow.x + arrow.points[i][0],
          arrow.y + arrow.points[i][1]
        )
      );
    }
  }
  const originalSegmentCountDiff = (nextSegment?.index ?? arrow.points.length) - (prevSegment?.index ?? 0) - 1;
  const nextFixedSegments = fixedSegments.map((segment) => {
    if (segment.index > deletedIdx) {
      return {
        ...segment,
        index: segment.index - originalSegmentCountDiff + (restoredPoints.length - 1)
      };
    }
    return segment;
  });
  const simplifiedPoints = nextPoints.flatMap((p, i) => {
    const prev = nextPoints[i - 1];
    const next = nextPoints[i + 1];
    if (prev && next) {
      const prevHeading = headingForPoint(p, prev);
      const nextHeading = headingForPoint(next, p);
      if (compareHeading(prevHeading, nextHeading)) {
        nextFixedSegments.forEach((segment) => {
          if (segment.index > i) {
            segment.index -= 1;
          }
        });
        return [];
      } else if (compareHeading(prevHeading, flipHeading(nextHeading))) {
        nextFixedSegments.forEach((segment) => {
          if (segment.index > i) {
            segment.index += 1;
          }
        });
        return [p, p];
      }
    }
    return [p];
  });
  return normalizeArrowElementUpdate(
    simplifiedPoints,
    nextFixedSegments,
    false,
    false
  );
};
var handleSegmentMove = (arrow, fixedSegments, startHeading, endHeading, hoveredStartElement, hoveredEndElement) => {
  const activelyModifiedSegmentIdx = fixedSegments.map((segment, i) => {
    if (arrow.fixedSegments == null || arrow.fixedSegments[i] === void 0 || arrow.fixedSegments[i].index !== segment.index) {
      return i;
    }
    return (segment.start[0] !== arrow.fixedSegments[i].start[0] && segment.end[0] !== arrow.fixedSegments[i].end[0]) !== (segment.start[1] !== arrow.fixedSegments[i].start[1] && segment.end[1] !== arrow.fixedSegments[i].end[1]) ? i : null;
  }).filter((idx) => idx !== null).shift();
  if (activelyModifiedSegmentIdx == null) {
    return { points: arrow.points };
  }
  const firstSegmentIdx = arrow.fixedSegments?.findIndex((segment) => segment.index === 1) ?? -1;
  const lastSegmentIdx = arrow.fixedSegments?.findIndex(
    (segment) => segment.index === arrow.points.length - 1
  ) ?? -1;
  const segmentLength = pointDistance(
    fixedSegments[activelyModifiedSegmentIdx].start,
    fixedSegments[activelyModifiedSegmentIdx].end
  );
  const segmentIsTooShort = segmentLength < BASE_PADDING + 5;
  if (firstSegmentIdx === -1 && fixedSegments[activelyModifiedSegmentIdx].index === 1 && hoveredStartElement) {
    const startIsHorizontal = headingIsHorizontal(startHeading);
    const startIsPositive = startIsHorizontal ? compareHeading(startHeading, HEADING_RIGHT) : compareHeading(startHeading, HEADING_DOWN);
    const padding = startIsPositive ? segmentIsTooShort ? segmentLength / 2 : BASE_PADDING : segmentIsTooShort ? -segmentLength / 2 : -BASE_PADDING;
    fixedSegments[activelyModifiedSegmentIdx].start = pointFrom(
      fixedSegments[activelyModifiedSegmentIdx].start[0] + (startIsHorizontal ? padding : 0),
      fixedSegments[activelyModifiedSegmentIdx].start[1] + (!startIsHorizontal ? padding : 0)
    );
  }
  if (lastSegmentIdx === -1 && fixedSegments[activelyModifiedSegmentIdx].index === arrow.points.length - 1 && hoveredEndElement) {
    const endIsHorizontal = headingIsHorizontal(endHeading);
    const endIsPositive = endIsHorizontal ? compareHeading(endHeading, HEADING_RIGHT) : compareHeading(endHeading, HEADING_DOWN);
    const padding = endIsPositive ? segmentIsTooShort ? segmentLength / 2 : BASE_PADDING : segmentIsTooShort ? -segmentLength / 2 : -BASE_PADDING;
    fixedSegments[activelyModifiedSegmentIdx].end = pointFrom(
      fixedSegments[activelyModifiedSegmentIdx].end[0] + (endIsHorizontal ? padding : 0),
      fixedSegments[activelyModifiedSegmentIdx].end[1] + (!endIsHorizontal ? padding : 0)
    );
  }
  const nextFixedSegments = fixedSegments.map((segment) => ({
    ...segment,
    start: pointFrom(
      arrow.x + segment.start[0],
      arrow.y + segment.start[1]
    ),
    end: pointFrom(
      arrow.x + segment.end[0],
      arrow.y + segment.end[1]
    )
  }));
  const newPoints = arrow.points.map(
    (p, i) => pointFrom(arrow.x + p[0], arrow.y + p[1])
  );
  const startIdx = nextFixedSegments[activelyModifiedSegmentIdx].index - 1;
  const endIdx = nextFixedSegments[activelyModifiedSegmentIdx].index;
  const start = nextFixedSegments[activelyModifiedSegmentIdx].start;
  const end = nextFixedSegments[activelyModifiedSegmentIdx].end;
  const prevSegmentIsHorizontal = newPoints[startIdx - 1] && !pointsEqual(newPoints[startIdx], newPoints[startIdx - 1]) ? headingForPointIsHorizontal(
    newPoints[startIdx - 1],
    newPoints[startIdx]
  ) : void 0;
  const nextSegmentIsHorizontal = newPoints[endIdx + 1] && !pointsEqual(newPoints[endIdx], newPoints[endIdx + 1]) ? headingForPointIsHorizontal(newPoints[endIdx + 1], newPoints[endIdx]) : void 0;
  if (prevSegmentIsHorizontal !== void 0) {
    const dir = prevSegmentIsHorizontal ? 1 : 0;
    newPoints[startIdx - 1][dir] = start[dir];
  }
  newPoints[startIdx] = start;
  newPoints[endIdx] = end;
  if (nextSegmentIsHorizontal !== void 0) {
    const dir = nextSegmentIsHorizontal ? 1 : 0;
    newPoints[endIdx + 1][dir] = end[dir];
  }
  const prevSegmentIdx = nextFixedSegments.findIndex(
    (segment) => segment.index === startIdx
  );
  if (prevSegmentIdx !== -1) {
    const dir = headingForPointIsHorizontal(
      nextFixedSegments[prevSegmentIdx].end,
      nextFixedSegments[prevSegmentIdx].start
    ) ? 1 : 0;
    nextFixedSegments[prevSegmentIdx].start[dir] = start[dir];
    nextFixedSegments[prevSegmentIdx].end = start;
  }
  const nextSegmentIdx = nextFixedSegments.findIndex(
    (segment) => segment.index === endIdx + 1
  );
  if (nextSegmentIdx !== -1) {
    const dir = headingForPointIsHorizontal(
      nextFixedSegments[nextSegmentIdx].end,
      nextFixedSegments[nextSegmentIdx].start
    ) ? 1 : 0;
    nextFixedSegments[nextSegmentIdx].end[dir] = end[dir];
    nextFixedSegments[nextSegmentIdx].start = end;
  }
  if (firstSegmentIdx === -1 && startIdx === 0) {
    const startIsHorizontal = hoveredStartElement ? headingIsHorizontal(startHeading) : headingForPointIsHorizontal(newPoints[1], newPoints[0]);
    newPoints.unshift(
      pointFrom(
        startIsHorizontal ? start[0] : arrow.x + arrow.points[0][0],
        !startIsHorizontal ? start[1] : arrow.y + arrow.points[0][1]
      )
    );
    if (hoveredStartElement) {
      newPoints.unshift(
        pointFrom(
          arrow.x + arrow.points[0][0],
          arrow.y + arrow.points[0][1]
        )
      );
    }
    for (const segment of nextFixedSegments) {
      segment.index += hoveredStartElement ? 2 : 1;
    }
  }
  if (lastSegmentIdx === -1 && endIdx === arrow.points.length - 1) {
    const endIsHorizontal = headingIsHorizontal(endHeading);
    newPoints.push(
      pointFrom(
        endIsHorizontal ? end[0] : arrow.x + arrow.points[arrow.points.length - 1][0],
        !endIsHorizontal ? end[1] : arrow.y + arrow.points[arrow.points.length - 1][1]
      )
    );
    if (hoveredEndElement) {
      newPoints.push(
        pointFrom(
          arrow.x + arrow.points[arrow.points.length - 1][0],
          arrow.y + arrow.points[arrow.points.length - 1][1]
        )
      );
    }
  }
  return normalizeArrowElementUpdate(
    newPoints,
    nextFixedSegments.map((segment) => ({
      ...segment,
      start: pointFrom(
        segment.start[0] - arrow.x,
        segment.start[1] - arrow.y
      ),
      end: pointFrom(
        segment.end[0] - arrow.x,
        segment.end[1] - arrow.y
      )
    })),
    false,
    // If you move a segment, there is no special point anymore
    false
    // If you move a segment, there is no special point anymore
  );
};
var handleEndpointDrag = (arrow, updatedPoints, fixedSegments, startHeading, endHeading, startGlobalPoint, endGlobalPoint, hoveredStartElement, hoveredEndElement) => {
  let startIsSpecial = arrow.startIsSpecial ?? null;
  let endIsSpecial = arrow.endIsSpecial ?? null;
  const globalUpdatedPoints = updatedPoints.map(
    (p, i) => i === 0 ? pointFrom(arrow.x + p[0], arrow.y + p[1]) : i === updatedPoints.length - 1 ? pointFrom(arrow.x + p[0], arrow.y + p[1]) : pointFrom(
      arrow.x + arrow.points[i][0],
      arrow.y + arrow.points[i][1]
    )
  );
  const nextFixedSegments = fixedSegments.map((segment) => ({
    ...segment,
    start: pointFrom(
      arrow.x + (segment.start[0] - updatedPoints[0][0]),
      arrow.y + (segment.start[1] - updatedPoints[0][1])
    ),
    end: pointFrom(
      arrow.x + (segment.end[0] - updatedPoints[0][0]),
      arrow.y + (segment.end[1] - updatedPoints[0][1])
    )
  }));
  const newPoints = [];
  const offset = 2 + (startIsSpecial ? 1 : 0);
  const endOffset = 2 + (endIsSpecial ? 1 : 0);
  while (newPoints.length + offset < globalUpdatedPoints.length - endOffset) {
    newPoints.push(globalUpdatedPoints[newPoints.length + offset]);
  }
  {
    const secondPoint = globalUpdatedPoints.at(startIsSpecial ? 2 : 1);
    const thirdPoint = globalUpdatedPoints.at(startIsSpecial ? 3 : 2);
    if (!secondPoint || !thirdPoint) {
      throw new Error(
        `Second and third points must exist when handling endpoint drag (${startIsSpecial})`
      );
    }
    const startIsHorizontal = headingIsHorizontal(startHeading);
    const secondIsHorizontal = headingIsHorizontal(
      vectorToHeading(vectorFromPoint(secondPoint, thirdPoint))
    );
    if (hoveredStartElement && startIsHorizontal === secondIsHorizontal) {
      const positive = startIsHorizontal ? compareHeading(startHeading, HEADING_RIGHT) : compareHeading(startHeading, HEADING_DOWN);
      newPoints.unshift(
        pointFrom(
          !secondIsHorizontal ? thirdPoint[0] : startGlobalPoint[0] + (positive ? BASE_PADDING : -BASE_PADDING),
          secondIsHorizontal ? thirdPoint[1] : startGlobalPoint[1] + (positive ? BASE_PADDING : -BASE_PADDING)
        )
      );
      newPoints.unshift(
        pointFrom(
          startIsHorizontal ? startGlobalPoint[0] + (positive ? BASE_PADDING : -BASE_PADDING) : startGlobalPoint[0],
          !startIsHorizontal ? startGlobalPoint[1] + (positive ? BASE_PADDING : -BASE_PADDING) : startGlobalPoint[1]
        )
      );
      if (!startIsSpecial) {
        startIsSpecial = true;
        for (const segment of nextFixedSegments) {
          if (segment.index > 1) {
            segment.index += 1;
          }
        }
      }
    } else {
      newPoints.unshift(
        pointFrom(
          !secondIsHorizontal ? secondPoint[0] : startGlobalPoint[0],
          secondIsHorizontal ? secondPoint[1] : startGlobalPoint[1]
        )
      );
      if (startIsSpecial) {
        startIsSpecial = false;
        for (const segment of nextFixedSegments) {
          if (segment.index > 1) {
            segment.index -= 1;
          }
        }
      }
    }
    newPoints.unshift(startGlobalPoint);
  }
  {
    const secondToLastPoint = globalUpdatedPoints.at(
      globalUpdatedPoints.length - (endIsSpecial ? 3 : 2)
    );
    const thirdToLastPoint = globalUpdatedPoints.at(
      globalUpdatedPoints.length - (endIsSpecial ? 4 : 3)
    );
    if (!secondToLastPoint || !thirdToLastPoint) {
      throw new Error(
        `Second and third to last points must exist when handling endpoint drag (${endIsSpecial})`
      );
    }
    const endIsHorizontal = headingIsHorizontal(endHeading);
    const secondIsHorizontal = headingForPointIsHorizontal(
      thirdToLastPoint,
      secondToLastPoint
    );
    if (hoveredEndElement && endIsHorizontal === secondIsHorizontal) {
      const positive = endIsHorizontal ? compareHeading(endHeading, HEADING_RIGHT) : compareHeading(endHeading, HEADING_DOWN);
      newPoints.push(
        pointFrom(
          !secondIsHorizontal ? thirdToLastPoint[0] : endGlobalPoint[0] + (positive ? BASE_PADDING : -BASE_PADDING),
          secondIsHorizontal ? thirdToLastPoint[1] : endGlobalPoint[1] + (positive ? BASE_PADDING : -BASE_PADDING)
        )
      );
      newPoints.push(
        pointFrom(
          endIsHorizontal ? endGlobalPoint[0] + (positive ? BASE_PADDING : -BASE_PADDING) : endGlobalPoint[0],
          !endIsHorizontal ? endGlobalPoint[1] + (positive ? BASE_PADDING : -BASE_PADDING) : endGlobalPoint[1]
        )
      );
      if (!endIsSpecial) {
        endIsSpecial = true;
      }
    } else {
      newPoints.push(
        pointFrom(
          !secondIsHorizontal ? secondToLastPoint[0] : endGlobalPoint[0],
          secondIsHorizontal ? secondToLastPoint[1] : endGlobalPoint[1]
        )
      );
      if (endIsSpecial) {
        endIsSpecial = false;
      }
    }
  }
  newPoints.push(endGlobalPoint);
  return normalizeArrowElementUpdate(
    newPoints,
    nextFixedSegments.map(({ index }) => ({
      index,
      start: newPoints[index - 1],
      end: newPoints[index]
    })).map((segment) => ({
      ...segment,
      start: pointFrom(
        segment.start[0] - startGlobalPoint[0],
        segment.start[1] - startGlobalPoint[1]
      ),
      end: pointFrom(
        segment.end[0] - startGlobalPoint[0],
        segment.end[1] - startGlobalPoint[1]
      )
    })),
    startIsSpecial,
    endIsSpecial
  );
};
var MAX_POS = 1e6;
var updateElbowArrowPoints = (arrow, elementsMap, updates, options) => {
  if (arrow.points.length < 2) {
    return { points: updates.points ?? arrow.points };
  }
  if (!define_import_meta_env_default.PROD) {
    invariant(
      !updates.points || updates.points.length >= 2,
      "Updated point array length must match the arrow point length, contain exactly the new start and end points or not be specified at all (i.e. you can't add new points between start and end manually to elbow arrows)"
    );
    invariant(
      !arrow.fixedSegments || arrow.fixedSegments.map((s) => s.start[0] === s.end[0] || s.start[1] === s.end[1]).every(Boolean),
      "Fixed segments must be either horizontal or vertical"
    );
    invariant(
      !updates.fixedSegments || updates.fixedSegments.map((s) => s.start[0] === s.end[0] || s.start[1] === s.end[1]).every(Boolean),
      "Updates to fixed segments must be either horizontal or vertical"
    );
    invariant(
      arrow.points.slice(1).map(
        (p, i) => p[0] === arrow.points[i][0] || p[1] === arrow.points[i][1]
      ),
      "Elbow arrow segments must be either horizontal or vertical"
    );
    invariant(
      updates.fixedSegments?.find(
        (segment) => segment.index === 1 && pointsEqual(segment.start, (updates.points ?? arrow.points)[0])
      ) == null && updates.fixedSegments?.find(
        (segment) => segment.index === (updates.points ?? arrow.points).length - 1 && pointsEqual(
          segment.end,
          (updates.points ?? arrow.points)[(updates.points ?? arrow.points).length - 1]
        )
      ) == null,
      "The first and last segments cannot be fixed"
    );
  }
  const fixedSegments = updates.fixedSegments ?? arrow.fixedSegments ?? [];
  const updatedPoints = updates.points ? updates.points && updates.points.length === 2 ? arrow.points.map(
    (p, idx) => idx === 0 ? updates.points[0] : idx === arrow.points.length - 1 ? updates.points[1] : p
  ) : updates.points.slice() : arrow.points.slice();
  const {
    startBinding: updatedStartBinding,
    endBinding: updatedEndBinding,
    ...restOfTheUpdates
  } = updates;
  const startBinding = typeof updatedStartBinding !== "undefined" ? updatedStartBinding : arrow.startBinding;
  const endBinding = typeof updatedEndBinding !== "undefined" ? updatedEndBinding : arrow.endBinding;
  const startElement = startBinding && getBindableElementForId(startBinding.elementId, elementsMap);
  const endElement = endBinding && getBindableElementForId(endBinding.elementId, elementsMap);
  const areUpdatedPointsValid = validateElbowPoints(updatedPoints);
  if (startBinding && !startElement && areUpdatedPointsValid || endBinding && !endElement && areUpdatedPointsValid || elementsMap.size === 0 && areUpdatedPointsValid || Object.keys(restOfTheUpdates).length === 0 && (startElement?.id !== startBinding?.elementId || endElement?.id !== endBinding?.elementId)) {
    return normalizeArrowElementUpdate(
      updatedPoints.map(
        (p) => pointFrom(arrow.x + p[0], arrow.y + p[1])
      ),
      arrow.fixedSegments,
      arrow.startIsSpecial,
      arrow.endIsSpecial
    );
  }
  const elbowArrowData = getElbowArrowData(
    {
      x: arrow.x,
      y: arrow.y,
      startBinding,
      endBinding,
      startArrowhead: arrow.startArrowhead,
      endArrowhead: arrow.endArrowhead,
      points: arrow.points
    },
    elementsMap,
    updatedPoints,
    options
  );
  const {
    startHeading,
    endHeading,
    startGlobalPoint,
    endGlobalPoint,
    hoveredStartElement,
    hoveredEndElement
  } = elbowArrowData;
  if (elementsMap.size === 0 && areUpdatedPointsValid) {
    return normalizeArrowElementUpdate(
      updatedPoints.map(
        (p) => pointFrom(arrow.x + p[0], arrow.y + p[1])
      ),
      arrow.fixedSegments,
      arrow.startIsSpecial,
      arrow.endIsSpecial
    );
  }
  if (!updates.points && !updates.fixedSegments && !updates.startBinding && !updates.endBinding) {
    return handleSegmentRenormalization(arrow, elementsMap);
  }
  if (updates.startBinding === arrow.startBinding && updates.endBinding === arrow.endBinding && (updates.points ?? []).every(
    (p, i) => pointsEqual(
      p,
      arrow.points[i] ?? pointFrom(Infinity, Infinity)
    )
  ) && areUpdatedPointsValid) {
    return {};
  }
  if (fixedSegments.length === 0) {
    return normalizeArrowElementUpdate(
      getElbowArrowRoute(arrow, elbowArrowData, elementsMap),
      fixedSegments,
      null,
      null
    );
  }
  if ((arrow.fixedSegments?.length ?? 0) > fixedSegments.length) {
    return handleSegmentRelease(arrow, fixedSegments, elementsMap);
  }
  if (!updates.points) {
    return handleSegmentMove(
      arrow,
      fixedSegments,
      startHeading,
      endHeading,
      hoveredStartElement,
      hoveredEndElement
    );
  }
  if (updates.points && updates.fixedSegments) {
    return updates;
  }
  return handleEndpointDrag(
    arrow,
    updatedPoints,
    fixedSegments,
    startHeading,
    endHeading,
    startGlobalPoint,
    endGlobalPoint,
    hoveredStartElement,
    hoveredEndElement
  );
};
var getElbowArrowData = (arrow, elementsMap, nextPoints, options) => {
  const origStartGlobalPoint = pointTranslate(nextPoints[0], vector(arrow.x, arrow.y));
  const origEndGlobalPoint = pointTranslate(nextPoints[nextPoints.length - 1], vector(arrow.x, arrow.y));
  const zoom = options?.zoom ?? DEFAULT_ZOOM;
  const startInside = options?.startInside ?? arrow.startBinding?.mode === "inside";
  const endInside = options?.endInside ?? arrow.endBinding?.mode === "inside";
  const startRevertsToOrbit = options?.startInside === false && options?.endInside !== void 0;
  const boundStartElement = arrow.startBinding ? getBindableElementForId(arrow.startBinding.elementId, elementsMap) : null;
  const boundEndElement = arrow.endBinding ? getBindableElementForId(arrow.endBinding.elementId, elementsMap) : null;
  let hoveredStartElement = null;
  let hoveredEndElement = null;
  if (options?.isDragging && options?.isBindingEnabled !== false) {
    let elements;
    const hitTest = (point) => getHoveredElement(
      point,
      elementsMap,
      elements ??= Array.from(elementsMap.values()),
      zoom
    ) || null;
    hoveredStartElement = startInside ? null : startRevertsToOrbit && arrow.startBinding ? boundStartElement : hitTest(origStartGlobalPoint);
    hoveredEndElement = endInside ? null : hitTest(origEndGlobalPoint);
  } else {
    hoveredStartElement = boundStartElement;
    hoveredEndElement = boundEndElement;
  }
  const startBoundInsideElement = startInside && options?.isDragging && options.startInside === void 0 ? boundStartElement : null;
  const endBoundInsideElement = endInside && options?.isDragging && options.endInside === void 0 ? boundEndElement : null;
  const startGlobalPoint = startBoundInsideElement && arrow.startBinding ? getGlobalFixedPointForBindableElement(
    arrow.startBinding.fixedPoint,
    startBoundInsideElement,
    elementsMap
  ) : getGlobalPoint(
    {
      ...arrow,
      angle: 0,
      type: "arrow",
      elbowed: true,
      points: nextPoints
    },
    "start",
    arrow.startBinding?.fixedPoint,
    origStartGlobalPoint,
    zoom,
    hoveredStartElement,
    elementsMap,
    options?.isDragging,
    // Ctrl disables binding for the dragged end; when dragging `end`,
    // a non-dragged start reverting to orbit still snaps to its outline.
    startRevertsToOrbit || options?.isBindingEnabled,
    options?.isMidpointSnappingEnabled
  );
  const endGlobalPoint = endBoundInsideElement && arrow.endBinding ? getGlobalFixedPointForBindableElement(
    arrow.endBinding.fixedPoint,
    endBoundInsideElement,
    elementsMap
  ) : getGlobalPoint(
    {
      ...arrow,
      angle: 0,
      type: "arrow",
      elbowed: true,
      points: nextPoints
    },
    "end",
    arrow.endBinding?.fixedPoint,
    origEndGlobalPoint,
    zoom,
    hoveredEndElement,
    elementsMap,
    options?.isDragging,
    options?.isBindingEnabled,
    options?.isMidpointSnappingEnabled
  );
  if (startInside) {
    hoveredStartElement = null;
  }
  if (endInside) {
    hoveredEndElement = null;
  }
  const startHeading = getBindPointHeading(
    startGlobalPoint,
    endGlobalPoint,
    hoveredStartElement,
    elementsMap,
    zoom
  );
  const endHeading = getBindPointHeading(
    endGlobalPoint,
    startGlobalPoint,
    hoveredEndElement,
    elementsMap,
    zoom
  );
  const startPointBounds = [
    startGlobalPoint[0] - 2,
    startGlobalPoint[1] - 2,
    startGlobalPoint[0] + 2,
    startGlobalPoint[1] + 2
  ];
  const endPointBounds = [
    endGlobalPoint[0] - 2,
    endGlobalPoint[1] - 2,
    endGlobalPoint[0] + 2,
    endGlobalPoint[1] + 2
  ];
  const startElementBounds = hoveredStartElement ? aabbForElement(
    hoveredStartElement,
    elementsMap,
    offsetFromHeading(
      startHeading,
      arrow.startArrowhead ? getBindingGap(hoveredStartElement) * 6 : getBindingGap(hoveredStartElement) * 2,
      1
    )
  ) : startPointBounds;
  const endElementBounds = hoveredEndElement ? aabbForElement(
    hoveredEndElement,
    elementsMap,
    offsetFromHeading(
      endHeading,
      arrow.endArrowhead ? getBindingGap(hoveredEndElement) * 6 : getBindingGap(hoveredEndElement) * 2,
      1
    )
  ) : endPointBounds;
  const boundsOverlap = pointInsideBounds(
    startGlobalPoint,
    hoveredEndElement ? aabbForElement(
      hoveredEndElement,
      elementsMap,
      offsetFromHeading(endHeading, BASE_PADDING, BASE_PADDING)
    ) : endPointBounds
  ) || pointInsideBounds(
    endGlobalPoint,
    hoveredStartElement ? aabbForElement(
      hoveredStartElement,
      elementsMap,
      offsetFromHeading(startHeading, BASE_PADDING, BASE_PADDING)
    ) : startPointBounds
  );
  const commonBounds = commonAABB(
    boundsOverlap ? [startPointBounds, endPointBounds] : [startElementBounds, endElementBounds]
  );
  const dynamicAABBs = generateDynamicAABBs(
    boundsOverlap ? startPointBounds : startElementBounds,
    boundsOverlap ? endPointBounds : endElementBounds,
    commonBounds,
    boundsOverlap ? offsetFromHeading(
      startHeading,
      !hoveredStartElement && !hoveredEndElement ? 0 : BASE_PADDING,
      0
    ) : offsetFromHeading(
      startHeading,
      !hoveredStartElement && !hoveredEndElement ? 0 : BASE_PADDING - (arrow.startArrowhead ? BASE_BINDING_GAP * 6 : BASE_BINDING_GAP * 2),
      BASE_PADDING
    ),
    boundsOverlap ? offsetFromHeading(
      endHeading,
      !hoveredStartElement && !hoveredEndElement ? 0 : BASE_PADDING,
      0
    ) : offsetFromHeading(
      endHeading,
      !hoveredStartElement && !hoveredEndElement ? 0 : BASE_PADDING - (arrow.endArrowhead ? BASE_BINDING_GAP * 6 : BASE_BINDING_GAP * 2),
      BASE_PADDING
    ),
    boundsOverlap,
    hoveredStartElement && aabbForElement(hoveredStartElement, elementsMap),
    hoveredEndElement && aabbForElement(hoveredEndElement, elementsMap)
  );
  const startDonglePosition = getDonglePosition(
    dynamicAABBs[0],
    startHeading,
    startGlobalPoint
  );
  const endDonglePosition = getDonglePosition(
    dynamicAABBs[1],
    endHeading,
    endGlobalPoint
  );
  return {
    dynamicAABBs,
    startDonglePosition,
    startGlobalPoint,
    startHeading,
    endDonglePosition,
    endGlobalPoint,
    endHeading,
    commonBounds,
    hoveredStartElement,
    hoveredEndElement,
    boundsOverlap,
    startElementBounds,
    endElementBounds
  };
};
var segmentCrossesBounds = (a2, b2, bounds) => doBoundsIntersect(
  [
    Math.min(a2[0], b2[0]),
    Math.min(a2[1], b2[1]),
    Math.max(a2[0], b2[0]),
    Math.max(a2[1], b2[1])
  ],
  bounds
);
var getSimpleRoute = (arrow, {
  startHeading,
  endHeading,
  startGlobalPoint,
  endGlobalPoint,
  hoveredStartElement,
  hoveredEndElement
}, elementsMap) => {
  const oneCorner = headingIsHorizontal(startHeading) !== headingIsHorizontal(endHeading);
  if (!hoveredStartElement || !hoveredEndElement || hoveredStartElement.id === hoveredEndElement.id || !oneCorner && !compareHeading(startHeading, flipHeading(endHeading))) {
    return null;
  }
  const ahead = (endGlobalPoint[0] - startGlobalPoint[0]) * startHeading[0] + (endGlobalPoint[1] - startGlobalPoint[1]) * startHeading[1];
  let firstLeg;
  let lastLeg;
  if (oneCorner) {
    firstLeg = ahead;
    lastLeg = (startGlobalPoint[0] - endGlobalPoint[0]) * endHeading[0] + (startGlobalPoint[1] - endGlobalPoint[1]) * endHeading[1];
  } else {
    firstLeg = ahead / 2;
    if (!arrow.startArrowhead !== !arrow.endArrowhead) {
      const arrowheadLeg = Math.max(
        ahead / 2,
        Math.min(BASE_PADDING, ahead - ELBOW_ARROW_CORNER_RADIUS * 2)
      );
      firstLeg = arrow.startArrowhead ? arrowheadLeg : ahead - arrowheadLeg;
    }
    lastLeg = ahead - firstLeg;
  }
  if (firstLeg <= Math.max(
    ELBOW_ARROW_CORNER_RADIUS / 2,
    arrow.startArrowhead ? getArrowheadSize(arrow.startArrowhead) : 0
  ) || lastLeg <= Math.max(
    ELBOW_ARROW_CORNER_RADIUS / 2,
    arrow.endArrowhead ? getArrowheadSize(arrow.endArrowhead) : 0
  )) {
    return null;
  }
  const firstTurn = pointFrom(
    startGlobalPoint[0] + startHeading[0] * firstLeg,
    startGlobalPoint[1] + startHeading[1] * firstLeg
  );
  const lastTurn = pointFrom(
    endGlobalPoint[0] + endHeading[0] * lastLeg,
    endGlobalPoint[1] + endHeading[1] * lastLeg
  );
  const [startBounds, endBounds] = [hoveredStartElement, hoveredEndElement].map(
    (element) => {
      const gap = getBindingGap(element);
      return aabbForElement(element, elementsMap, [gap, gap, gap, gap]);
    }
  );
  if (segmentCrossesBounds(startGlobalPoint, firstTurn, endBounds) || segmentCrossesBounds(firstTurn, lastTurn, startBounds) || segmentCrossesBounds(firstTurn, lastTurn, endBounds) || segmentCrossesBounds(lastTurn, endGlobalPoint, startBounds)) {
    return null;
  }
  return [startGlobalPoint, firstTurn, lastTurn, endGlobalPoint];
};
var getElbowArrowRoute = (arrow, elbowArrowData, elementsMap) => getElbowArrowCornerPoints(
  removeElbowArrowShortSegments(
    getSimpleRoute(arrow, elbowArrowData, elementsMap) ?? getElbowArrowGridRoute(arrow, elbowArrowData) ?? []
  )
);
var getElbowArrowGridRoute = (arrow, elbowArrowData) => {
  const {
    dynamicAABBs,
    startDonglePosition,
    startGlobalPoint,
    startHeading,
    endDonglePosition,
    endGlobalPoint,
    endHeading,
    commonBounds,
    hoveredEndElement
  } = elbowArrowData;
  const grid = calculateGrid(
    dynamicAABBs,
    startDonglePosition ? startDonglePosition : startGlobalPoint,
    startHeading,
    endDonglePosition ? endDonglePosition : endGlobalPoint,
    endHeading,
    commonBounds
  );
  const startDongle = startDonglePosition && pointToGridNode(startDonglePosition, grid);
  const endDongle = endDonglePosition && pointToGridNode(endDonglePosition, grid);
  const endNode = pointToGridNode(endGlobalPoint, grid);
  if (endNode && hoveredEndElement) {
    endNode.closed = true;
  }
  const startNode = pointToGridNode(startGlobalPoint, grid);
  if (startNode && arrow.startBinding) {
    startNode.closed = true;
  }
  const dongleOverlap = startDongle && endDongle && (pointInsideBounds(startDongle.pos, dynamicAABBs[1]) || pointInsideBounds(endDongle.pos, dynamicAABBs[0]));
  const path2 = astar(
    startDongle ? startDongle : startNode,
    endDongle ? endDongle : endNode,
    grid,
    startHeading ? startHeading : HEADING_RIGHT,
    endHeading ? endHeading : HEADING_RIGHT,
    dongleOverlap ? [] : dynamicAABBs
  );
  if (path2) {
    const points = path2.map((node) => [
      node.pos[0],
      node.pos[1]
    ]);
    startDongle && points.unshift(startGlobalPoint);
    endDongle && points.push(endGlobalPoint);
    return points;
  }
  return null;
};
var offsetFromHeading = (heading, head, side) => {
  switch (heading) {
    case HEADING_UP:
      return [head, side, side, side];
    case HEADING_RIGHT:
      return [side, head, side, side];
    case HEADING_DOWN:
      return [side, side, head, side];
  }
  return [side, side, side, head];
};
var astar = (start, end, grid, startHeading, endHeading, aabbs) => {
  const bendMultiplier = m_dist(start.pos, end.pos);
  const open = new BinaryHeap((node) => node.f);
  open.push(start);
  while (open.size() > 0) {
    const current = open.pop();
    if (!current || current.closed) {
      continue;
    }
    if (current === end) {
      return pathTo(start, current);
    }
    current.closed = true;
    const neighbors = getNeighbors(current.addr, grid);
    for (let i = 0; i < 4; i++) {
      const neighbor = neighbors[i];
      if (!neighbor || neighbor.closed) {
        continue;
      }
      const neighborHalfPoint = pointScaleFromOrigin(
        neighbor.pos,
        current.pos,
        0.5
      );
      if (isAnyTrue(
        ...aabbs.map((aabb) => pointInsideBounds(neighborHalfPoint, aabb))
      )) {
        continue;
      }
      const neighborHeading = neighborIndexToHeading(i);
      const previousDirection = current.parent ? vectorToHeading(vectorFromPoint(current.pos, current.parent.pos)) : startHeading;
      const reverseHeading = flipHeading(previousDirection);
      const neighborIsReverseRoute = compareHeading(reverseHeading, neighborHeading) || gridAddressesEqual(start.addr, neighbor.addr) && compareHeading(neighborHeading, startHeading) || gridAddressesEqual(end.addr, neighbor.addr) && compareHeading(neighborHeading, endHeading);
      if (neighborIsReverseRoute) {
        continue;
      }
      const directionChange = previousDirection !== neighborHeading;
      const gScore = current.g + m_dist(neighbor.pos, current.pos) + (directionChange ? Math.pow(bendMultiplier, 3) : 0);
      const beenVisited = neighbor.visited;
      if (!beenVisited || gScore < neighbor.g) {
        const estBendCount = estimateSegmentCount(
          neighbor,
          end,
          neighborHeading,
          endHeading
        );
        neighbor.visited = true;
        neighbor.parent = current;
        neighbor.h = m_dist(end.pos, neighbor.pos) + estBendCount * Math.pow(bendMultiplier, 2);
        neighbor.g = gScore;
        neighbor.f = neighbor.g + neighbor.h;
        if (!beenVisited) {
          open.push(neighbor);
        } else {
          open.rescoreElement(neighbor);
        }
      }
    }
  }
  return null;
};
var pathTo = (start, node) => {
  let curr = node;
  const path2 = [];
  while (curr.parent) {
    path2.unshift(curr);
    curr = curr.parent;
  }
  path2.unshift(start);
  return path2;
};
var m_dist = (a2, b2) => Math.abs(a2[0] - b2[0]) + Math.abs(a2[1] - b2[1]);
var generateDynamicAABBs = (a2, b2, common, startDifference, endDifference, disableSideHack, startElementBounds, endElementBounds) => {
  const startEl = startElementBounds ?? a2;
  const endEl = endElementBounds ?? b2;
  const [startUp, startRight, startDown, startLeft] = startDifference ?? [
    0,
    0,
    0,
    0
  ];
  const [endUp, endRight, endDown, endLeft] = endDifference ?? [0, 0, 0, 0];
  const first = [
    a2[0] > b2[2] ? a2[1] > b2[3] || a2[3] < b2[1] ? Math.min((startEl[0] + endEl[2]) / 2, a2[0] - startLeft) : (startEl[0] + endEl[2]) / 2 : a2[0] > b2[0] ? a2[0] - startLeft : common[0] - startLeft,
    a2[1] > b2[3] ? a2[0] > b2[2] || a2[2] < b2[0] ? Math.min((startEl[1] + endEl[3]) / 2, a2[1] - startUp) : (startEl[1] + endEl[3]) / 2 : a2[1] > b2[1] ? a2[1] - startUp : common[1] - startUp,
    a2[2] < b2[0] ? a2[1] > b2[3] || a2[3] < b2[1] ? Math.max((startEl[2] + endEl[0]) / 2, a2[2] + startRight) : (startEl[2] + endEl[0]) / 2 : a2[2] < b2[2] ? a2[2] + startRight : common[2] + startRight,
    a2[3] < b2[1] ? a2[0] > b2[2] || a2[2] < b2[0] ? Math.max((startEl[3] + endEl[1]) / 2, a2[3] + startDown) : (startEl[3] + endEl[1]) / 2 : a2[3] < b2[3] ? a2[3] + startDown : common[3] + startDown
  ];
  const second = [
    b2[0] > a2[2] ? b2[1] > a2[3] || b2[3] < a2[1] ? Math.min((endEl[0] + startEl[2]) / 2, b2[0] - endLeft) : (endEl[0] + startEl[2]) / 2 : b2[0] > a2[0] ? b2[0] - endLeft : common[0] - endLeft,
    b2[1] > a2[3] ? b2[0] > a2[2] || b2[2] < a2[0] ? Math.min((endEl[1] + startEl[3]) / 2, b2[1] - endUp) : (endEl[1] + startEl[3]) / 2 : b2[1] > a2[1] ? b2[1] - endUp : common[1] - endUp,
    b2[2] < a2[0] ? b2[1] > a2[3] || b2[3] < a2[1] ? Math.max((endEl[2] + startEl[0]) / 2, b2[2] + endRight) : (endEl[2] + startEl[0]) / 2 : b2[2] < a2[2] ? b2[2] + endRight : common[2] + endRight,
    b2[3] < a2[1] ? b2[0] > a2[2] || b2[2] < a2[0] ? Math.max((endEl[3] + startEl[1]) / 2, b2[3] + endDown) : (endEl[3] + startEl[1]) / 2 : b2[3] < a2[3] ? b2[3] + endDown : common[3] + endDown
  ];
  const c = commonAABB([first, second]);
  if (!disableSideHack && first[2] - first[0] + second[2] - second[0] > c[2] - c[0] + 1e-11 && first[3] - first[1] + second[3] - second[1] > c[3] - c[1] + 1e-11) {
    const [endCenterX, endCenterY] = [
      (second[0] + second[2]) / 2,
      (second[1] + second[3]) / 2
    ];
    if (b2[0] > a2[2] && a2[1] > b2[3]) {
      const cX = first[2] + (second[0] - first[2]) / 2;
      const cY = second[3] + (first[1] - second[3]) / 2;
      if (vectorCross(
        vector(a2[2] - endCenterX, a2[1] - endCenterY),
        vector(a2[0] - endCenterX, a2[3] - endCenterY)
      ) > 0) {
        return [
          [first[0], first[1], cX, first[3]],
          [cX, second[1], second[2], second[3]]
        ];
      }
      return [
        [first[0], cY, first[2], first[3]],
        [second[0], second[1], second[2], cY]
      ];
    } else if (a2[2] < b2[0] && a2[3] < b2[1]) {
      const cX = first[2] + (second[0] - first[2]) / 2;
      const cY = first[3] + (second[1] - first[3]) / 2;
      if (vectorCross(
        vector(a2[0] - endCenterX, a2[1] - endCenterY),
        vector(a2[2] - endCenterX, a2[3] - endCenterY)
      ) > 0) {
        return [
          [first[0], first[1], first[2], cY],
          [second[0], cY, second[2], second[3]]
        ];
      }
      return [
        [first[0], first[1], cX, first[3]],
        [cX, second[1], second[2], second[3]]
      ];
    } else if (a2[0] > b2[2] && a2[3] < b2[1]) {
      const cX = second[2] + (first[0] - second[2]) / 2;
      const cY = first[3] + (second[1] - first[3]) / 2;
      if (vectorCross(
        vector(a2[2] - endCenterX, a2[1] - endCenterY),
        vector(a2[0] - endCenterX, a2[3] - endCenterY)
      ) > 0) {
        return [
          [cX, first[1], first[2], first[3]],
          [second[0], second[1], cX, second[3]]
        ];
      }
      return [
        [first[0], first[1], first[2], cY],
        [second[0], cY, second[2], second[3]]
      ];
    } else if (a2[0] > b2[2] && a2[1] > b2[3]) {
      const cX = second[2] + (first[0] - second[2]) / 2;
      const cY = second[3] + (first[1] - second[3]) / 2;
      if (vectorCross(
        vector(a2[0] - endCenterX, a2[1] - endCenterY),
        vector(a2[2] - endCenterX, a2[3] - endCenterY)
      ) > 0) {
        return [
          [cX, first[1], first[2], first[3]],
          [second[0], second[1], cX, second[3]]
        ];
      }
      return [
        [first[0], cY, first[2], first[3]],
        [second[0], second[1], second[2], cY]
      ];
    }
  }
  return [first, second];
};
var calculateGrid = (aabbs, start, startHeading, end, endHeading, common) => {
  const horizontal = /* @__PURE__ */ new Set();
  const vertical = /* @__PURE__ */ new Set();
  if (startHeading === HEADING_LEFT || startHeading === HEADING_RIGHT) {
    vertical.add(start[1]);
  } else {
    horizontal.add(start[0]);
  }
  if (endHeading === HEADING_LEFT || endHeading === HEADING_RIGHT) {
    vertical.add(end[1]);
  } else {
    horizontal.add(end[0]);
  }
  aabbs.forEach((aabb) => {
    horizontal.add(aabb[0]);
    horizontal.add(aabb[2]);
    vertical.add(aabb[1]);
    vertical.add(aabb[3]);
  });
  horizontal.add(common[0]);
  horizontal.add(common[2]);
  vertical.add(common[1]);
  vertical.add(common[3]);
  const _vertical = Array.from(vertical).sort((a2, b2) => a2 - b2);
  const _horizontal = Array.from(horizontal).sort((a2, b2) => a2 - b2);
  return {
    row: _vertical.length,
    col: _horizontal.length,
    data: _vertical.flatMap(
      (y, row) => _horizontal.map(
        (x, col) => ({
          f: 0,
          g: 0,
          h: 0,
          closed: false,
          visited: false,
          parent: null,
          addr: [col, row],
          pos: [x, y]
        })
      )
    )
  };
};
var getDonglePosition = (bounds, heading, p) => {
  switch (heading) {
    case HEADING_UP:
      return pointFrom(p[0], bounds[1]);
    case HEADING_RIGHT:
      return pointFrom(bounds[2], p[1]);
    case HEADING_DOWN:
      return pointFrom(p[0], bounds[3]);
  }
  return pointFrom(bounds[0], p[1]);
};
var estimateSegmentCount = (start, end, startHeading, endHeading) => {
  if (endHeading === HEADING_RIGHT) {
    switch (startHeading) {
      case HEADING_RIGHT: {
        if (start.pos[0] >= end.pos[0]) {
          return 4;
        }
        if (start.pos[1] === end.pos[1]) {
          return 0;
        }
        return 2;
      }
      case HEADING_UP:
        if (start.pos[1] > end.pos[1] && start.pos[0] < end.pos[0]) {
          return 1;
        }
        return 3;
      case HEADING_DOWN:
        if (start.pos[1] < end.pos[1] && start.pos[0] < end.pos[0]) {
          return 1;
        }
        return 3;
      case HEADING_LEFT:
        if (start.pos[1] === end.pos[1]) {
          return 4;
        }
        return 2;
    }
  } else if (endHeading === HEADING_LEFT) {
    switch (startHeading) {
      case HEADING_RIGHT:
        if (start.pos[1] === end.pos[1]) {
          return 4;
        }
        return 2;
      case HEADING_UP:
        if (start.pos[1] > end.pos[1] && start.pos[0] > end.pos[0]) {
          return 1;
        }
        return 3;
      case HEADING_DOWN:
        if (start.pos[1] < end.pos[1] && start.pos[0] > end.pos[0]) {
          return 1;
        }
        return 3;
      case HEADING_LEFT:
        if (start.pos[0] <= end.pos[0]) {
          return 4;
        }
        if (start.pos[1] === end.pos[1]) {
          return 0;
        }
        return 2;
    }
  } else if (endHeading === HEADING_UP) {
    switch (startHeading) {
      case HEADING_RIGHT:
        if (start.pos[1] > end.pos[1] && start.pos[0] < end.pos[0]) {
          return 1;
        }
        return 3;
      case HEADING_UP:
        if (start.pos[1] >= end.pos[1]) {
          return 4;
        }
        if (start.pos[0] === end.pos[0]) {
          return 0;
        }
        return 2;
      case HEADING_DOWN:
        if (start.pos[0] === end.pos[0]) {
          return 4;
        }
        return 2;
      case HEADING_LEFT:
        if (start.pos[1] > end.pos[1] && start.pos[0] > end.pos[0]) {
          return 1;
        }
        return 3;
    }
  } else if (endHeading === HEADING_DOWN) {
    switch (startHeading) {
      case HEADING_RIGHT:
        if (start.pos[1] < end.pos[1] && start.pos[0] < end.pos[0]) {
          return 1;
        }
        return 3;
      case HEADING_UP:
        if (start.pos[0] === end.pos[0]) {
          return 4;
        }
        return 2;
      case HEADING_DOWN:
        if (start.pos[1] <= end.pos[1]) {
          return 4;
        }
        if (start.pos[0] === end.pos[0]) {
          return 0;
        }
        return 2;
      case HEADING_LEFT:
        if (start.pos[1] < end.pos[1] && start.pos[0] > end.pos[0]) {
          return 1;
        }
        return 3;
    }
  }
  return 0;
};
var getNeighbors = ([col, row], grid) => [
  gridNodeFromAddr([col, row - 1], grid),
  gridNodeFromAddr([col + 1, row], grid),
  gridNodeFromAddr([col, row + 1], grid),
  gridNodeFromAddr([col - 1, row], grid)
];
var gridNodeFromAddr = ([col, row], grid) => {
  if (col < 0 || col >= grid.col || row < 0 || row >= grid.row) {
    return null;
  }
  return grid.data[row * grid.col + col] ?? null;
};
var pointToGridNode = (point, grid) => {
  for (let col = 0; col < grid.col; col++) {
    for (let row = 0; row < grid.row; row++) {
      const candidate = gridNodeFromAddr([col, row], grid);
      if (candidate && point[0] === candidate.pos[0] && point[1] === candidate.pos[1]) {
        return candidate;
      }
    }
  }
  return null;
};
var commonAABB = (aabbs) => [
  Math.min(...aabbs.map((aabb) => aabb[0])),
  Math.min(...aabbs.map((aabb) => aabb[1])),
  Math.max(...aabbs.map((aabb) => aabb[2])),
  Math.max(...aabbs.map((aabb) => aabb[3]))
];
var getBindableElementForId = (id, elementsMap) => {
  const element = elementsMap.get(id);
  if (element && isBindableElement(element)) {
    return element;
  }
  return null;
};
var normalizeArrowElementUpdate = (global2, nextFixedSegments, startIsSpecial, endIsSpecial) => {
  const offsetX = global2[0][0];
  const offsetY = global2[0][1];
  let points = global2.map(
    (p) => pointTranslate(
      p,
      vectorScale(vectorFromPoint(global2[0]), -1)
    )
  );
  if (offsetX < -MAX_POS || offsetX > MAX_POS || offsetY < -MAX_POS || offsetY > MAX_POS || offsetX + points[points.length - 1][0] < -MAX_POS || offsetX + points[points.length - 1][0] > MAX_POS || offsetY + points[points.length - 1][1] < -MAX_POS || offsetY + points[points.length - 1][1] > MAX_POS) {
    console.error(
      "Elbow arrow normalization is outside reasonable bounds (> 1e6)",
      {
        x: offsetX,
        y: offsetY,
        points,
        ...getSizeFromPoints(points)
      }
    );
  }
  points = points.map(
    ([x, y]) => pointFrom(clamp(x, -1e6, 1e6), clamp(y, -1e6, 1e6))
  );
  return {
    points,
    x: clamp(offsetX, -1e6, 1e6),
    y: clamp(offsetY, -1e6, 1e6),
    fixedSegments: (nextFixedSegments?.length ?? 0) > 0 ? nextFixedSegments : null,
    ...getSizeFromPoints(points),
    startIsSpecial,
    endIsSpecial
  };
};
var getElbowArrowCornerPoints = (points) => {
  if (points.length > 1) {
    let previousHorizontal = Math.abs(points[0][1] - points[1][1]) < Math.abs(points[0][0] - points[1][0]);
    return points.filter((p, idx) => {
      if (idx === 0 || idx === points.length - 1) {
        return true;
      }
      const next = points[idx + 1];
      const nextHorizontal = Math.abs(p[1] - next[1]) < Math.abs(p[0] - next[0]);
      if (previousHorizontal === nextHorizontal) {
        previousHorizontal = nextHorizontal;
        return false;
      }
      previousHorizontal = nextHorizontal;
      return true;
    });
  }
  return points;
};
var removeElbowArrowShortSegments = (points) => {
  if (points.length >= 4) {
    return points.filter((p, idx) => {
      if (idx === 0 || idx === points.length - 1) {
        return true;
      }
      const prev = points[idx - 1];
      const prevDist = pointDistance(prev, p);
      return prevDist > DEDUP_TRESHOLD;
    });
  }
  return points;
};
var neighborIndexToHeading = (idx) => {
  switch (idx) {
    case 0:
      return HEADING_UP;
    case 1:
      return HEADING_RIGHT;
    case 2:
      return HEADING_DOWN;
  }
  return HEADING_LEFT;
};
var getGlobalPoint = (arrow, startOrEnd, fixedPointRatio, initialPoint, zoom, element, elementsMap, isDragging, isBindingEnabled2 = true, isMidpointSnappingEnabled = true) => {
  if (isDragging) {
    if (isBindingEnabled2 && element && elementsMap) {
      return bindPointToSnapToElementOutline(
        arrow,
        element,
        startOrEnd,
        elementsMap,
        zoom,
        void 0,
        isMidpointSnappingEnabled
      );
    }
    return initialPoint;
  }
  if (element) {
    return getGlobalFixedPointForBindableElement(
      fixedPointRatio || [0, 0],
      element,
      elementsMap ?? arrayToMap([element])
    );
  }
  return initialPoint;
};
var getBindPointHeading = (p, otherPoint, hoveredElement, elementsMap, zoom) => getHeadingForElbowArrowSnap(
  p,
  otherPoint,
  hoveredElement,
  hoveredElement && aabbForElement(
    hoveredElement,
    elementsMap,
    Array(4).fill(distanceToElement(hoveredElement, elementsMap, p))
  ),
  p,
  elementsMap,
  zoom
);
var getHoveredElement = (origPoint, elementsMap, elements, zoom) => {
  return getHoveredElementForBinding(origPoint, elements, elementsMap, zoom);
};
var gridAddressesEqual = (a2, b2) => a2[0] === b2[0] && a2[1] === b2[1];
var validateElbowPoints = (points, tolerance = DEDUP_TRESHOLD) => points.slice(1).map(
  (p, i) => Math.abs(p[0] - points[i][0]) < tolerance || Math.abs(p[1] - points[i][1]) < tolerance
).every(Boolean);

// packages/element/src/mutateElement.ts
var mutateElement = (element, elementsMap, updates, options) => {
  let didChange = false;
  const { points, fixedSegments, fileId, arc } = updates;
  if (isElbowArrow(element) && (Object.keys(updates).length === 0 || // normalization case
  typeof points !== "undefined" || // repositioning
  typeof fixedSegments !== "undefined")) {
    updates = {
      ...updates,
      angle: 0,
      ...updateElbowArrowPoints(
        {
          ...element,
          x: updates.x ?? element.x,
          y: updates.y ?? element.y
        },
        elementsMap,
        updates,
        options
      )
    };
  } else if (typeof points !== "undefined") {
    updates = { ...getSizeFromPoints(points), ...updates };
  }
  for (const key in updates) {
    const value = updates[key];
    if (typeof value !== "undefined") {
      if (element[key] === value && // if object, always update because its attrs could have changed
      // (except for specific keys we handle below)
      (typeof value !== "object" || value === null || key === "groupIds" || key === "scale")) {
        continue;
      }
      if (key === "scale") {
        const prevScale = element[key];
        const nextScale = value;
        if (prevScale[0] === nextScale[0] && prevScale[1] === nextScale[1]) {
          continue;
        }
      } else if (key === "points") {
        const prevPoints = element[key];
        const nextPoints = value;
        if (prevPoints.length === nextPoints.length) {
          let didChangePoints = false;
          let index = prevPoints.length;
          while (--index) {
            const prevPoint = prevPoints[index];
            const nextPoint = nextPoints[index];
            if (prevPoint[0] !== nextPoint[0] || prevPoint[1] !== nextPoint[1]) {
              didChangePoints = true;
              break;
            }
          }
          if (!didChangePoints) {
            continue;
          }
        }
      }
      element[key] = value;
      didChange = true;
    }
  }
  if (!didChange) {
    return element;
  }
  if (typeof updates.height !== "undefined" || typeof updates.width !== "undefined" || typeof fileId != "undefined" || typeof points !== "undefined" || typeof arc !== "undefined") {
    ShapeCache.delete(element);
  }
  element.version = updates.version ?? element.version + 1;
  element.versionNonce = updates.versionNonce ?? randomInteger();
  element.updated = getUpdatedTimestamp();
  return element;
};
var newElementWith = (element, updates, force = false) => {
  let didChange = false;
  for (const key in updates) {
    const value = updates[key];
    if (typeof value !== "undefined") {
      if (element[key] === value && // if object, always update because its attrs could have changed
      (typeof value !== "object" || value === null)) {
        continue;
      }
      didChange = true;
    }
  }
  if (!didChange && !force) {
    return element;
  }
  return {
    ...element,
    ...updates,
    version: updates.version ?? element.version + 1,
    versionNonce: updates.versionNonce ?? randomInteger(),
    updated: getUpdatedTimestamp()
  };
};

// packages/element/src/linearElementEditor.ts
var getNormalizedPoints = ({
  points
}) => {
  const offsetX = points[0][0];
  const offsetY = points[0][1];
  return {
    points: points.map((p) => {
      return pointFrom(p[0] - offsetX, p[1] - offsetY);
    }),
    offsetX,
    offsetY
  };
};
var BoundTextPositionCache = /* @__PURE__ */ new WeakMap();
var LinearElementEditor = class _LinearElementEditor {
  elementId;
  /** indices */
  selectedPointsIndices;
  initialState;
  /** whether you're dragging a point */
  isDragging;
  lastUncommittedPoint;
  lastCommittedPoint;
  pointerOffset;
  hoverPointIndex;
  segmentMidPointHoveredCoords;
  hoveredFocusPointBinding;
  draggedFocusPointBinding;
  elbowed;
  customLineAngle;
  isEditing;
  // @deprecated renamed to initialState because the data is used during linear
  // element click creation as well (with multiple pointer down events)
  // @ts-ignore
  pointerDownState;
  constructor(element, elementsMap, isEditing = false) {
    this.elementId = element.id;
    if (!pointsEqual(element.points[0], pointFrom(0, 0))) {
      console.error("Linear element is not normalized", Error().stack);
      mutateElement(
        element,
        elementsMap,
        _LinearElementEditor.getNormalizeElementPointsAndCoords(element)
      );
    }
    this.selectedPointsIndices = null;
    this.lastUncommittedPoint = null;
    this.lastCommittedPoint = null;
    this.isDragging = false;
    this.pointerOffset = { x: 0, y: 0 };
    this.initialState = {
      prevSelectedPointsIndices: null,
      lastClickedPoint: -1,
      origin: null,
      segmentMidpoint: {
        value: null,
        index: null,
        added: false
      },
      arrowStartIsInside: false,
      arrowOtherEndpointInitialBinding: null,
      altFocusPoint: null,
      elbowDragEnclosingIds: null
    };
    this.hoverPointIndex = -1;
    this.segmentMidPointHoveredCoords = null;
    this.hoveredFocusPointBinding = null;
    this.draggedFocusPointBinding = null;
    this.elbowed = isElbowArrow(element) && element.elbowed;
    this.customLineAngle = null;
    this.isEditing = isEditing;
  }
  // ---------------------------------------------------------------------------
  // static methods
  // ---------------------------------------------------------------------------
  static POINT_HANDLE_SIZE = 10;
  /**
   * @param id the `elementId` from the instance of this class (so that we can
   *  statically guarantee this method returns an ExcalidrawLinearElement)
   */
  static getElement(id, elementsMap) {
    const element = elementsMap.get(id);
    if (element) {
      return element;
    }
    return null;
  }
  static handleBoxSelection(event, appState, setState, elementsMap) {
    if (!appState.selectedLinearElement?.isEditing || !appState.selectionElement) {
      return false;
    }
    const { selectedLinearElement } = appState;
    const { selectedPointsIndices, elementId } = selectedLinearElement;
    const element = _LinearElementEditor.getElement(elementId, elementsMap);
    if (!element) {
      return false;
    }
    const [selectionX1, selectionY1, selectionX2, selectionY2] = getElementAbsoluteCoords(appState.selectionElement, elementsMap);
    const pointsSceneCoords = _LinearElementEditor.getPointsGlobalCoordinates(
      element,
      elementsMap
    );
    const nextSelectedPoints = pointsSceneCoords.reduce((acc, point, index) => {
      if (point[0] >= selectionX1 && point[0] <= selectionX2 && point[1] >= selectionY1 && point[1] <= selectionY2 || event.shiftKey && selectedPointsIndices?.includes(index)) {
        acc.push(index);
      }
      return acc;
    }, []).filter((index) => {
      if (isElbowArrow(element) && index !== 0 && index !== element.points.length - 1) {
        return false;
      }
      return true;
    });
    setState({
      selectedLinearElement: {
        ...selectedLinearElement,
        selectedPointsIndices: nextSelectedPoints.length ? nextSelectedPoints : null
      }
    });
  }
  static handlePointerMove(event, app, scenePointerX, scenePointerY, linearElementEditor) {
    const elementsMap = app.scene.getNonDeletedElementsMap();
    const elements = app.scene.getNonDeletedElements();
    const { elementId } = linearElementEditor;
    const element = _LinearElementEditor.getElement(elementId, elementsMap);
    invariant(element, "Element being dragged must exist in the scene");
    invariant(element.points.length > 1, "Element must have at least 2 points");
    const idx = element.points.length - 1;
    const point = element.points[idx];
    const pivotPoint = element.points[idx - 1];
    const customLineAngle = linearElementEditor.customLineAngle ?? determineCustomLinearAngle(pivotPoint, element.points[idx]);
    let deltaX = 0;
    let deltaY = 0;
    if (shouldRotateWithDiscreteAngle(event)) {
      const [width, height] = _LinearElementEditor._getShiftLockedDelta(
        element,
        elementsMap,
        pivotPoint,
        pointFrom(scenePointerX, scenePointerY),
        event[KEYS.CTRL_OR_CMD] ? null : app.getEffectiveGridSize(),
        customLineAngle
      );
      const target = pointFrom(
        width + pivotPoint[0],
        height + pivotPoint[1]
      );
      deltaX = target[0] - point[0];
      deltaY = target[1] - point[1];
    } else {
      const newDraggingPointPosition = _LinearElementEditor.createPointAt(
        element,
        elementsMap,
        scenePointerX - linearElementEditor.pointerOffset.x,
        scenePointerY - linearElementEditor.pointerOffset.y,
        event[KEYS.CTRL_OR_CMD] ? null : app.getEffectiveGridSize()
      );
      deltaX = newDraggingPointPosition[0] - point[0];
      deltaY = newDraggingPointPosition[1] - point[1];
    }
    let suggestedBinding = null;
    const { positions, updates, inside, hit } = pointDraggingUpdates(
      [idx],
      deltaX,
      deltaY,
      scenePointerX,
      scenePointerY,
      elementsMap,
      element,
      elements,
      app,
      shouldRotateWithDiscreteAngle(event),
      event.altKey,
      linearElementEditor
    );
    const angleLocked = shouldRotateWithDiscreteAngle(event);
    _LinearElementEditor.movePoints(
      element,
      app.scene,
      positions,
      {
        startBinding: updates?.startBinding,
        endBinding: updates?.endBinding
      },
      {
        isBindingEnabled: app.state.isBindingEnabled,
        isMidpointSnappingEnabled: app.state.isMidpointSnappingEnabled && !angleLocked && !app.state.gridModeEnabled,
        ...inside
      }
    );
    if (isBindingElement(element, false)) {
      if (isBindingEnabled(app.state)) {
        suggestedBinding = updates?.suggestedBinding ?? null;
      }
    }
    if (isBindingElement(element)) {
      if (hit) {
        moveArrowAboveBindable(element, hit, app.scene);
      }
    }
    if (app.state.selectedLinearElement?.customLineAngle === customLineAngle && linearElementEditor.initialState.altFocusPoint && (!suggestedBinding || isShallowEqual(app.state.suggestedBinding ?? [], suggestedBinding))) {
      return null;
    }
    const startBindingElement = isBindingElement(element) && element.startBinding && elementsMap.get(
      element.startBinding.elementId
    );
    const newLinearElementEditor = {
      ...linearElementEditor,
      customLineAngle,
      initialState: {
        ...linearElementEditor.initialState,
        altFocusPoint: !linearElementEditor.initialState.altFocusPoint && startBindingElement && updates?.suggestedBinding?.element.id !== startBindingElement.id ? projectFixedPointOntoDiagonal(
          element,
          pointFrom(element.x, element.y),
          startBindingElement,
          "start",
          elementsMap,
          app.state.zoom,
          app.state.isMidpointSnappingEnabled && !angleLocked && !app.state.gridModeEnabled
        ) : linearElementEditor.initialState.altFocusPoint
      }
    };
    return {
      selectedLinearElement: newLinearElementEditor,
      suggestedBinding
    };
  }
  static handlePointDragging(event, app, scenePointerX, scenePointerY, linearElementEditor) {
    const elementsMap = app.scene.getNonDeletedElementsMap();
    const elements = app.scene.getNonDeletedElements();
    const { elbowed, elementId, initialState } = linearElementEditor;
    const selectedPointsIndices = Array.from(
      linearElementEditor.selectedPointsIndices ?? []
    );
    let { lastClickedPoint } = initialState;
    const element = _LinearElementEditor.getElement(elementId, elementsMap);
    invariant(element, "Element being dragged must exist in the scene");
    invariant(element.points.length > 1, "Element must have at least 2 points");
    invariant(
      selectedPointsIndices,
      "There must be selected points in order to drag them"
    );
    if (elbowed) {
      selectedPointsIndices.some((pointIdx, idx) => {
        if (pointIdx > 0 && pointIdx !== element.points.length - 1) {
          selectedPointsIndices[idx] = element.points.length - 1;
          lastClickedPoint = element.points.length - 1;
          return true;
        }
        return false;
      });
    }
    if (lastClickedPoint < 0 || !selectedPointsIndices.includes(lastClickedPoint) || !element.points[lastClickedPoint]) {
      console.error(
        `There must be a valid lastClickedPoint in order to drag it. selectedPointsIndices(${JSON.stringify(
          selectedPointsIndices
        )}) points(0..${element.points.length - 1}) lastClickedPoint(${lastClickedPoint}) isElbowArrow: ${elbowed}`
      );
      lastClickedPoint = element.points.length - 1;
    }
    const draggingPoint = element.points[lastClickedPoint];
    const pivotPoint = element.points[lastClickedPoint === 0 ? 1 : lastClickedPoint - 1];
    const singlePointDragged = selectedPointsIndices.length === 1;
    const customLineAngle = linearElementEditor.customLineAngle ?? determineCustomLinearAngle(pivotPoint, element.points[lastClickedPoint]);
    const startIsSelected = selectedPointsIndices.includes(0);
    const endIsSelected = selectedPointsIndices.includes(
      element.points.length - 1
    );
    let deltaX = 0;
    let deltaY = 0;
    if (shouldRotateWithDiscreteAngle(event) && singlePointDragged) {
      const [width, height] = _LinearElementEditor._getShiftLockedDelta(
        element,
        elementsMap,
        pivotPoint,
        pointFrom(scenePointerX, scenePointerY),
        event[KEYS.CTRL_OR_CMD] ? null : app.getEffectiveGridSize(),
        customLineAngle
      );
      const target = pointFrom(
        width + pivotPoint[0],
        height + pivotPoint[1]
      );
      deltaX = target[0] - draggingPoint[0];
      deltaY = target[1] - draggingPoint[1];
    } else {
      const newDraggingPointPosition = _LinearElementEditor.createPointAt(
        element,
        elementsMap,
        scenePointerX - linearElementEditor.pointerOffset.x,
        scenePointerY - linearElementEditor.pointerOffset.y,
        event[KEYS.CTRL_OR_CMD] ? null : app.getEffectiveGridSize()
      );
      deltaX = newDraggingPointPosition[0] - draggingPoint[0];
      deltaY = newDraggingPointPosition[1] - draggingPoint[1];
    }
    let suggestedBinding = null;
    const { positions, updates, inside, hit } = pointDraggingUpdates(
      selectedPointsIndices,
      deltaX,
      deltaY,
      scenePointerX,
      scenePointerY,
      elementsMap,
      element,
      elements,
      app,
      shouldRotateWithDiscreteAngle(event) && singlePointDragged,
      event.altKey,
      linearElementEditor
    );
    const angleLocked = shouldRotateWithDiscreteAngle(event) && singlePointDragged;
    _LinearElementEditor.movePoints(
      element,
      app.scene,
      positions,
      {
        startBinding: updates?.startBinding,
        endBinding: updates?.endBinding
      },
      {
        isBindingEnabled: app.state.isBindingEnabled,
        isMidpointSnappingEnabled: app.state.isMidpointSnappingEnabled && !angleLocked && !app.state.gridModeEnabled,
        ...inside
      }
    );
    if (isBindingElement(element, false)) {
      if (isBindingEnabled(app.state) && (startIsSelected || endIsSelected)) {
        suggestedBinding = updates?.suggestedBinding ?? null;
      }
    }
    if (isBindingElement(element) && startIsSelected !== endIsSelected) {
      if (hit) {
        moveArrowAboveBindable(element, hit, app.scene);
      }
    }
    const boundTextElement = getBoundTextElement(element, elementsMap);
    if (boundTextElement) {
      handleBindTextResize(
        element,
        app.scene,
        false,
        false,
        false,
        false,
        app.renderEnvironment
      );
    }
    const newSelectedPointsIndices = elbowed ? endIsSelected ? [element.points.length - 1] : [0] : selectedPointsIndices;
    const newLastClickedPoint = elbowed ? newSelectedPointsIndices[0] : lastClickedPoint;
    const newSelectedMidPointHoveredCoords = !startIsSelected && !endIsSelected ? _LinearElementEditor.getPointGlobalCoordinates(
      element,
      draggingPoint,
      elementsMap
    ) : null;
    const newHoverPointIndex = newLastClickedPoint;
    const startBindingElement = isBindingElement(element) && element.startBinding && elementsMap.get(
      element.startBinding.elementId
    );
    const endBindingElement = isBindingElement(element) && element.endBinding && elementsMap.get(
      element.endBinding.elementId
    );
    const altFocusPointBindableElement = endIsSelected && // The "other" end (i.e. "end") is dragged
    startBindingElement && updates?.suggestedBinding?.element.id !== startBindingElement.id ? startBindingElement : startIsSelected && // The "other" end (i.e. "start") is dragged
    endBindingElement && updates?.suggestedBinding?.element.id !== endBindingElement.id ? endBindingElement : null;
    const newLinearElementEditor = {
      ...linearElementEditor,
      selectedPointsIndices: newSelectedPointsIndices,
      initialState: {
        ...linearElementEditor.initialState,
        lastClickedPoint: newLastClickedPoint,
        altFocusPoint: !linearElementEditor.initialState.altFocusPoint && // We only set it once per arrow drag
        isBindingElement(element) && altFocusPointBindableElement ? projectFixedPointOntoDiagonal(
          element,
          pointFrom(element.x, element.y),
          altFocusPointBindableElement,
          "start",
          elementsMap,
          app.state.zoom,
          app.state.isMidpointSnappingEnabled && !angleLocked && !app.state.gridModeEnabled
        ) : linearElementEditor.initialState.altFocusPoint
      },
      segmentMidPointHoveredCoords: newSelectedMidPointHoveredCoords,
      hoverPointIndex: newHoverPointIndex,
      isDragging: true,
      customLineAngle
    };
    return {
      selectedLinearElement: newLinearElementEditor,
      suggestedBinding
    };
  }
  static handlePointerUp(event, editingLinearElement, appState, scene) {
    const elementsMap = scene.getNonDeletedElementsMap();
    const {
      elementId,
      selectedPointsIndices,
      isDragging,
      initialState: pointerDownState
    } = editingLinearElement;
    const element = _LinearElementEditor.getElement(elementId, elementsMap);
    if (!element) {
      return editingLinearElement;
    }
    if (isDragging && selectedPointsIndices) {
      for (const selectedPoint of selectedPointsIndices) {
        if (selectedPoint === 0 || selectedPoint === element.points.length - 1) {
          if (isPathALoop(element.points, appState.zoom.value)) {
            if (isLineElement(element)) {
              scene.mutateElement(
                element,
                {
                  ...toggleLinePolygonState(element, true)
                },
                {
                  informMutation: false,
                  isDragging: false
                }
              );
            }
            _LinearElementEditor.movePoints(
              element,
              scene,
              /* @__PURE__ */ new Map([
                [
                  selectedPoint,
                  {
                    point: selectedPoint === 0 ? element.points[element.points.length - 1] : element.points[0]
                  }
                ]
              ])
            );
          }
        }
      }
    }
    return {
      ...editingLinearElement,
      segmentMidPointHoveredCoords: null,
      hoverPointIndex: -1,
      // if clicking without previously dragging a point(s), and not holding
      // shift, deselect all points except the one clicked. If holding shift,
      // toggle the point.
      selectedPointsIndices: isDragging || event.shiftKey ? !isDragging && event.shiftKey && pointerDownState.prevSelectedPointsIndices?.includes(
        pointerDownState.lastClickedPoint
      ) ? selectedPointsIndices && selectedPointsIndices.filter(
        (pointIndex) => pointIndex !== pointerDownState.lastClickedPoint
      ) : selectedPointsIndices : selectedPointsIndices?.includes(pointerDownState.lastClickedPoint) ? [pointerDownState.lastClickedPoint] : selectedPointsIndices,
      isDragging: false,
      customLineAngle: null,
      initialState: {
        ...editingLinearElement.initialState,
        origin: null,
        arrowStartIsInside: false,
        arrowOtherEndpointInitialBinding: null,
        elbowDragEnclosingIds: null
      }
    };
  }
  static getEditorMidPoints = (element, elementsMap, appState) => {
    const boundText = getBoundTextElement(element, elementsMap);
    if (!isElbowArrow(element) && !appState.selectedLinearElement?.isEditing && element.points.length > 2 && !boundText) {
      return [];
    }
    const points = _LinearElementEditor.getPointsGlobalCoordinates(
      element,
      elementsMap
    );
    let index = 0;
    const midpoints = [];
    while (index < points.length - 1) {
      if (_LinearElementEditor.isSegmentTooShort(
        element,
        element.points[index],
        element.points[index + 1],
        index,
        appState.zoom,
        elementsMap
      )) {
        midpoints.push(null);
        index++;
        continue;
      }
      const segmentMidPoint = _LinearElementEditor.getSegmentMidPoint(
        element,
        index + 1,
        elementsMap
      );
      midpoints.push(segmentMidPoint);
      index++;
    }
    return midpoints;
  };
  static getSegmentMidpointHitCoords = (linearElementEditor, scenePointer, appState, elementsMap) => {
    const { elementId } = linearElementEditor;
    const element = _LinearElementEditor.getElement(elementId, elementsMap);
    if (!element) {
      return null;
    }
    const clickedPointIndex = _LinearElementEditor.getPointIndexUnderCursor(
      element,
      elementsMap,
      appState.zoom,
      scenePointer.x,
      scenePointer.y
    );
    if (!isElbowArrow(element) && clickedPointIndex >= 0) {
      return null;
    }
    const points = _LinearElementEditor.getPointsGlobalCoordinates(
      element,
      elementsMap
    );
    if (points.length >= 3 && !appState.selectedLinearElement?.isEditing && !isElbowArrow(element)) {
      return null;
    }
    const threshold = (_LinearElementEditor.POINT_HANDLE_SIZE + 1) / appState.zoom.value;
    const existingSegmentMidpointHitCoords = linearElementEditor.segmentMidPointHoveredCoords;
    if (existingSegmentMidpointHitCoords) {
      const distance3 = pointDistance(
        pointFrom(
          existingSegmentMidpointHitCoords[0],
          existingSegmentMidpointHitCoords[1]
        ),
        pointFrom(scenePointer.x, scenePointer.y)
      );
      if (distance3 <= threshold) {
        return existingSegmentMidpointHitCoords;
      }
    }
    let index = 0;
    const midPoints = _LinearElementEditor.getEditorMidPoints(
      element,
      elementsMap,
      appState
    );
    while (index < midPoints.length) {
      if (midPoints[index] !== null) {
        const distance3 = pointDistance(
          midPoints[index],
          pointFrom(scenePointer.x, scenePointer.y)
        );
        if (distance3 <= threshold) {
          return midPoints[index];
        }
      }
      index++;
    }
    return null;
  };
  static isSegmentTooShort(element, startPoint, endPoint, index, zoom, elementsMap) {
    if (isElbowArrow(element)) {
      if (index >= 0 && index < element.points.length) {
        return pointDistance(startPoint, endPoint) * zoom.value < _LinearElementEditor.POINT_HANDLE_SIZE / 2;
      }
      return false;
    }
    let distance3 = pointDistance(startPoint, endPoint);
    if (element.points.length > 2 && element.roundness) {
      const [lines, curves] = deconstructLinearOrFreeDrawElement(
        element,
        elementsMap
      );
      invariant(
        lines.length === 0 && curves.length > 0,
        "Only linears built out of curves are supported"
      );
      invariant(
        lines.length + curves.length >= index,
        "Invalid segment index while calculating mid point"
      );
      distance3 = curveLength(curves[index]);
    }
    return distance3 * zoom.value < _LinearElementEditor.POINT_HANDLE_SIZE * 4;
  }
  static getSegmentMidPoint(element, index, elementsMap) {
    if (isElbowArrow(element)) {
      invariant(
        element.points.length >= index,
        "Invalid segment index while calculating elbow arrow mid point"
      );
      const p = pointCenter(element.points[index - 1], element.points[index]);
      return pointFrom(element.x + p[0], element.y + p[1]);
    }
    const [lines, curves] = deconstructLinearOrFreeDrawElement(
      element,
      elementsMap
    );
    invariant(
      lines.length === 0 && curves.length > 0 || lines.length > 0 && curves.length === 0,
      "Only linears built out of either segments or curves are supported"
    );
    invariant(
      lines.length + curves.length >= index,
      "Invalid segment index while calculating mid point"
    );
    if (lines.length) {
      const segment = lines[index - 1];
      return pointCenter(segment[0], segment[1]);
    }
    if (curves.length) {
      const segment = curves[index - 1];
      return curvePointAtLength(segment, 0.5);
    }
    invariant(false, "Invalid segment type while calculating mid point");
  }
  static getSegmentMidPointIndex(linearElementEditor, appState, midPoint, elementsMap) {
    const element = _LinearElementEditor.getElement(
      linearElementEditor.elementId,
      elementsMap
    );
    if (!element) {
      return -1;
    }
    const midPoints = _LinearElementEditor.getEditorMidPoints(
      element,
      elementsMap,
      appState
    );
    let index = 0;
    while (index < midPoints.length) {
      if (_LinearElementEditor.arePointsEqual(midPoint, midPoints[index])) {
        return index + 1;
      }
      index++;
    }
    return -1;
  }
  static handlePointerDown(event, app, store, scenePointer, linearElementEditor, scene) {
    const appState = app.state;
    const elementsMap = scene.getNonDeletedElementsMap();
    const ret = {
      didAddPoint: false,
      hitElement: null,
      hitBoundText: false,
      linearElementEditor: null
    };
    if (!linearElementEditor) {
      return ret;
    }
    const { elementId } = linearElementEditor;
    const element = _LinearElementEditor.getElement(elementId, elementsMap);
    if (!element) {
      return ret;
    }
    const segmentMidpoint = _LinearElementEditor.getSegmentMidpointHitCoords(
      linearElementEditor,
      scenePointer,
      appState,
      elementsMap
    );
    const point = pointFrom(scenePointer.x, scenePointer.y);
    let segmentMidpointIndex = null;
    if (segmentMidpoint) {
      segmentMidpointIndex = _LinearElementEditor.getSegmentMidPointIndex(
        linearElementEditor,
        appState,
        segmentMidpoint,
        elementsMap
      );
    } else if (event.altKey && appState.selectedLinearElement?.isEditing) {
      if (linearElementEditor.lastUncommittedPoint == null) {
        scene.mutateElement(element, {
          points: [
            ...element.points,
            _LinearElementEditor.createPointAt(
              element,
              elementsMap,
              scenePointer.x,
              scenePointer.y,
              event[KEYS.CTRL_OR_CMD] ? null : app.getEffectiveGridSize()
            )
          ]
        });
        ret.didAddPoint = true;
      }
      store.scheduleCapture();
      ret.linearElementEditor = {
        ...linearElementEditor,
        initialState: {
          prevSelectedPointsIndices: linearElementEditor.selectedPointsIndices,
          lastClickedPoint: -1,
          origin: point,
          segmentMidpoint: {
            value: segmentMidpoint,
            index: segmentMidpointIndex,
            added: false
          },
          arrowStartIsInside: !!app.state.newElement && (app.state.bindMode === "inside" || app.state.bindMode === "skip"),
          altFocusPoint: null,
          arrowOtherEndpointInitialBinding: element.startBinding,
          elbowDragEnclosingIds: null
        },
        selectedPointsIndices: [element.points.length - 1],
        lastUncommittedPoint: null
      };
      ret.didAddPoint = true;
      return ret;
    }
    const pointIndexUnderCursor = _LinearElementEditor.getPointIndexUnderCursor(
      element,
      elementsMap,
      appState.zoom,
      scenePointer.x,
      scenePointer.y
    );
    const clickedPointIsHandle = _LinearElementEditor.isPointHandle(
      element,
      pointIndexUnderCursor
    );
    const boundTextElement = getBoundTextElement(element, elementsMap);
    let boundTextGrabOffset = null;
    if (!event.altKey && !clickedPointIsHandle && // the segment midpoint knob keeps precedence over the label sitting
    // on top of it, so a labeled arrow can still be bent at its middle
    !segmentMidpoint && boundTextElement && isArrowElement(element) && app.arrowText.isBoundTextGrabbable(
      element,
      scenePointer.x,
      scenePointer.y
    )) {
      const { x: textX, y: textY } = _LinearElementEditor.getBoundTextElementPosition(
        element,
        boundTextElement,
        elementsMap
      );
      boundTextGrabOffset = {
        x: scenePointer.x - (textX + boundTextElement.width / 2),
        y: scenePointer.y - (textY + boundTextElement.height / 2)
      };
    }
    const clickedPointIndex = boundTextGrabOffset ? -1 : pointIndexUnderCursor;
    ret.hitBoundText = !!boundTextGrabOffset;
    if (clickedPointIndex >= 0 || segmentMidpoint || boundTextGrabOffset) {
      ret.hitElement = element;
    }
    const [x1, y1, x2, y2] = getElementAbsoluteCoords(element, elementsMap);
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const targetPoint = clickedPointIndex > -1 && pointRotateRads(
      pointFrom(
        element.x + element.points[clickedPointIndex][0],
        element.y + element.points[clickedPointIndex][1]
      ),
      pointFrom(cx, cy),
      element.angle
    );
    const nextSelectedPointsIndices = clickedPointIndex > -1 || event.shiftKey ? event.shiftKey || linearElementEditor.selectedPointsIndices?.includes(clickedPointIndex) ? normalizeSelectedPoints([
      ...linearElementEditor.selectedPointsIndices || [],
      clickedPointIndex
    ]) : [clickedPointIndex] : null;
    let elbowDragEnclosingIds = null;
    if (isElbowArrow(element) && targetPoint && (clickedPointIndex === 0 || clickedPointIndex === element.points.length - 1)) {
      elbowDragEnclosingIds = getElbowDragEnclosingIds(
        targetPoint,
        clickedPointIndex === 0 ? element.startBinding : element.endBinding,
        scene.getNonDeletedElements(),
        elementsMap,
        app.state.zoom
      );
    }
    ret.linearElementEditor = {
      ...linearElementEditor,
      initialState: {
        prevSelectedPointsIndices: linearElementEditor.selectedPointsIndices,
        lastClickedPoint: clickedPointIndex,
        origin: point,
        segmentMidpoint: {
          value: segmentMidpoint,
          index: segmentMidpointIndex,
          added: false
        },
        arrowStartIsInside: !!app.state.newElement && (app.state.bindMode === "inside" || app.state.bindMode === "skip"),
        altFocusPoint: null,
        arrowOtherEndpointInitialBinding: nextSelectedPointsIndices?.includes(0) ? element.endBinding : element.startBinding,
        elbowDragEnclosingIds
      },
      selectedPointsIndices: nextSelectedPointsIndices,
      pointerOffset: targetPoint ? {
        x: scenePointer.x - targetPoint[0],
        y: scenePointer.y - targetPoint[1]
      } : boundTextGrabOffset ?? { x: 0, y: 0 }
    };
    return ret;
  }
  static arePointsEqual(point1, point2) {
    if (!point1 && !point2) {
      return true;
    }
    if (!point1 || !point2) {
      return false;
    }
    return pointsEqual(point1, point2);
  }
  static handlePointerMoveInEditMode(event, scenePointerX, scenePointerY, app) {
    const appState = app.state;
    if (!appState.selectedLinearElement?.isEditing) {
      return null;
    }
    const { elementId, lastUncommittedPoint } = appState.selectedLinearElement;
    const elementsMap = app.scene.getNonDeletedElementsMap();
    const element = _LinearElementEditor.getElement(elementId, elementsMap);
    if (!element) {
      return appState.selectedLinearElement;
    }
    const { points } = element;
    const lastPoint = points[points.length - 1];
    if (!event.altKey) {
      if (lastPoint === lastUncommittedPoint) {
        _LinearElementEditor.deletePoints(element, app, [points.length - 1]);
      }
      return appState.selectedLinearElement?.lastUncommittedPoint ? {
        ...appState.selectedLinearElement,
        lastUncommittedPoint: null
      } : appState.selectedLinearElement;
    }
    let newPoint;
    if (shouldRotateWithDiscreteAngle(event) && points.length >= 2) {
      const anchor = points[points.length - 2];
      const [width, height] = _LinearElementEditor._getShiftLockedDelta(
        element,
        elementsMap,
        anchor,
        pointFrom(scenePointerX, scenePointerY),
        event[KEYS.CTRL_OR_CMD] ? null : app.getEffectiveGridSize()
      );
      newPoint = pointFrom(width + anchor[0], height + anchor[1]);
    } else {
      newPoint = _LinearElementEditor.createPointAt(
        element,
        elementsMap,
        scenePointerX - appState.selectedLinearElement.pointerOffset.x,
        scenePointerY - appState.selectedLinearElement.pointerOffset.y,
        event[KEYS.CTRL_OR_CMD] || isElbowArrow(element) ? null : app.getEffectiveGridSize()
      );
    }
    if (lastPoint === lastUncommittedPoint) {
      _LinearElementEditor.movePoints(
        element,
        app.scene,
        /* @__PURE__ */ new Map([
          [
            element.points.length - 1,
            {
              point: newPoint
            }
          ]
        ])
      );
    } else {
      _LinearElementEditor.addPoints(element, app.scene, [newPoint]);
    }
    return {
      ...appState.selectedLinearElement,
      lastUncommittedPoint: element.points[element.points.length - 1]
    };
  }
  /** scene coords */
  static getPointGlobalCoordinates(element, p, elementsMap) {
    const [x1, y1, x2, y2] = getElementAbsoluteCoords(element, elementsMap);
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const { x, y } = element;
    return pointRotateRads(
      pointFrom(x + p[0], y + p[1]),
      pointFrom(cx, cy),
      element.angle
    );
  }
  /** scene coords */
  static getPointsGlobalCoordinates(element, elementsMap) {
    const [x1, y1, x2, y2] = getElementAbsoluteCoords(element, elementsMap);
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    return element.points.map((p) => {
      const { x, y } = element;
      return pointRotateRads(
        pointFrom(x + p[0], y + p[1]),
        pointFrom(cx, cy),
        element.angle
      );
    });
  }
  static getPointAtIndexGlobalCoordinates(element, indexMaybeFromEnd, elementsMap) {
    const index = indexMaybeFromEnd < 0 ? element.points.length + indexMaybeFromEnd : indexMaybeFromEnd;
    const [, , , , cx, cy] = getElementAbsoluteCoords(element, elementsMap);
    const center = pointFrom(cx, cy);
    const p = element.points[index];
    const { x, y } = element;
    return p ? pointRotateRads(
      pointFrom(x + p[0], y + p[1]),
      center,
      element.angle
    ) : pointRotateRads(pointFrom(x, y), center, element.angle);
  }
  static pointFromAbsoluteCoords(element, absoluteCoords, elementsMap) {
    if (isElbowArrow(element)) {
      return pointFrom(
        absoluteCoords[0] - element.x,
        absoluteCoords[1] - element.y
      );
    }
    const [x1, y1, x2, y2] = getElementAbsoluteCoords(element, elementsMap);
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const [x, y] = pointRotateRads(
      pointFrom(absoluteCoords[0], absoluteCoords[1]),
      pointFrom(cx, cy),
      -element.angle
    );
    return pointFrom(x - element.x, y - element.y);
  }
  /**
   * Whether the point at `index` is an interactive handle. Elbow arrows only
   * expose their endpoints; their intermediate route points are not draggable.
   */
  static isPointHandle(element, index) {
    return index >= 0 && (!isElbowArrow(element) || index === 0 || index === element.points.length - 1);
  }
  static getPointIndexUnderCursor(element, elementsMap, zoom, x, y) {
    const pointHandles = _LinearElementEditor.getPointsGlobalCoordinates(
      element,
      elementsMap
    );
    let idx = pointHandles.length;
    while (--idx > -1) {
      const p = pointHandles[idx];
      if (pointDistance(pointFrom(x, y), pointFrom(p[0], p[1])) * zoom.value < // +1px to account for outline stroke
      _LinearElementEditor.POINT_HANDLE_SIZE + 1) {
        return idx;
      }
    }
    return -1;
  }
  static createPointAt(element, elementsMap, scenePointerX, scenePointerY, gridSize) {
    const pointerOnGrid = getGridPoint(scenePointerX, scenePointerY, gridSize);
    const [x1, y1, x2, y2] = getElementAbsoluteCoords(element, elementsMap);
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const [rotatedX, rotatedY] = pointRotateRads(
      pointFrom(pointerOnGrid[0], pointerOnGrid[1]),
      pointFrom(cx, cy),
      -element.angle
    );
    return pointFrom(rotatedX - element.x, rotatedY - element.y);
  }
  /**
   * Normalizes line points so that the start point is at [0,0]. This is
   * expected in various parts of the codebase.
   *
   * Also returns normalized x and y coords to account for the normalization
   * of the points.
   */
  static getNormalizeElementPointsAndCoords(element) {
    const { points, offsetX, offsetY } = getNormalizedPoints(element);
    return {
      points,
      x: element.x + offsetX,
      y: element.y + offsetY
    };
  }
  // element-mutating methods
  // ---------------------------------------------------------------------------
  static duplicateSelectedPoints(appState, scene) {
    invariant(
      appState.selectedLinearElement?.isEditing,
      "Not currently editing a linear element"
    );
    const elementsMap = scene.getNonDeletedElementsMap();
    const { selectedPointsIndices, elementId } = appState.selectedLinearElement;
    const element = _LinearElementEditor.getElement(elementId, elementsMap);
    invariant(
      element,
      "The linear element does not exist in the provided Scene"
    );
    invariant(
      selectedPointsIndices != null,
      "There are no selected points to duplicate"
    );
    const { points } = element;
    const nextSelectedIndices = [];
    let pointAddedToEnd = false;
    let indexCursor = -1;
    const nextPoints = points.reduce((acc, p, index) => {
      ++indexCursor;
      acc.push(p);
      const isSelected = selectedPointsIndices.includes(index);
      if (isSelected) {
        const nextPoint = points[index + 1];
        if (!nextPoint) {
          pointAddedToEnd = true;
        }
        acc.push(
          nextPoint ? pointFrom((p[0] + nextPoint[0]) / 2, (p[1] + nextPoint[1]) / 2) : pointFrom(p[0], p[1])
        );
        nextSelectedIndices.push(indexCursor + 1);
        ++indexCursor;
      }
      return acc;
    }, []);
    scene.mutateElement(element, { points: nextPoints });
    if (pointAddedToEnd) {
      const lastPoint = element.points[element.points.length - 1];
      _LinearElementEditor.movePoints(
        element,
        scene,
        /* @__PURE__ */ new Map([
          [
            element.points.length - 1,
            { point: pointFrom(lastPoint[0] + 30, lastPoint[1] + 30) }
          ]
        ])
      );
    }
    return {
      ...appState,
      selectedLinearElement: {
        ...appState.selectedLinearElement,
        selectedPointsIndices: nextSelectedIndices
      }
    };
  }
  static deletePoints(element, app, pointIndices) {
    const isUncommittedPoint = app.state.selectedLinearElement?.isEditing && app.state.selectedLinearElement?.lastUncommittedPoint === element.points[element.points.length - 1];
    const nextPoints = element.points.filter((_, idx) => {
      return !pointIndices.includes(idx);
    });
    const isPolygon = isLineElement(element) && element.polygon;
    if (isPolygon && (isUncommittedPoint || pointIndices.includes(0) || pointIndices.includes(element.points.length - 1))) {
      nextPoints[0] = pointFrom(
        nextPoints[nextPoints.length - 1][0],
        nextPoints[nextPoints.length - 1][1]
      );
    }
    const {
      points: normalizedPoints,
      offsetX,
      offsetY
    } = getNormalizedPoints({ points: nextPoints });
    _LinearElementEditor._updatePoints(
      element,
      app.scene,
      normalizedPoints,
      offsetX,
      offsetY
    );
  }
  static addPoints(element, scene, addedPoints) {
    const nextPoints = [...element.points, ...addedPoints];
    if (isLineElement(element) && element.polygon) {
      nextPoints[0] = pointFrom(
        nextPoints[nextPoints.length - 1][0],
        nextPoints[nextPoints.length - 1][1]
      );
    }
    const {
      points: normalizedPoints,
      offsetX,
      offsetY
    } = getNormalizedPoints({ points: nextPoints });
    _LinearElementEditor._updatePoints(
      element,
      scene,
      normalizedPoints,
      offsetX,
      offsetY
    );
  }
  static movePoints(element, scene, pointUpdates, otherUpdates, options) {
    const { points } = element;
    if (isLineElement(element) && element.polygon) {
      const firstPointUpdate = pointUpdates.get(0);
      const lastPointUpdate = pointUpdates.get(points.length - 1);
      if (firstPointUpdate) {
        pointUpdates.set(points.length - 1, {
          point: pointFrom(
            firstPointUpdate.point[0],
            firstPointUpdate.point[1]
          ),
          isDragging: firstPointUpdate.isDragging
        });
      } else if (lastPointUpdate) {
        pointUpdates.set(0, {
          point: pointFrom(lastPointUpdate.point[0], lastPointUpdate.point[1]),
          isDragging: lastPointUpdate.isDragging
        });
      }
    }
    const updatedOriginPoint = pointUpdates.get(0)?.point ?? pointFrom(0, 0);
    const [offsetX, offsetY] = updatedOriginPoint;
    const nextPoints = isElbowArrow(element) ? [
      pointUpdates.get(0)?.point ?? points[0],
      pointUpdates.get(points.length - 1)?.point ?? points[points.length - 1]
    ] : points.map((p, idx) => {
      const current = pointUpdates.get(idx)?.point ?? p;
      if (options?.moveMidPointsWithElement && idx !== 0 && idx !== points.length - 1 && !pointUpdates.has(idx)) {
        return current;
      }
      return pointFrom(
        current[0] - offsetX,
        current[1] - offsetY
      );
    });
    _LinearElementEditor._updatePoints(
      element,
      scene,
      nextPoints,
      offsetX,
      offsetY,
      otherUpdates,
      {
        isDragging: Array.from(pointUpdates.values()).some((t) => t.isDragging),
        isBindingEnabled: options?.isBindingEnabled,
        isMidpointSnappingEnabled: options?.isMidpointSnappingEnabled,
        startInside: options?.startInside,
        endInside: options?.endInside
      }
    );
  }
  static shouldAddMidpoint(linearElementEditor, pointerCoords, appState, elementsMap) {
    const element = _LinearElementEditor.getElement(
      linearElementEditor.elementId,
      elementsMap
    );
    if (element && isElbowArrow(element)) {
      return false;
    }
    if (!element) {
      return false;
    }
    const { segmentMidpoint } = linearElementEditor.initialState;
    if (segmentMidpoint.added || segmentMidpoint.value === null || segmentMidpoint.index === null || linearElementEditor.initialState.origin === null) {
      return false;
    }
    const origin = linearElementEditor.initialState.origin;
    const dist2 = pointDistance(
      origin,
      pointFrom(pointerCoords.x, pointerCoords.y)
    );
    if (!appState.selectedLinearElement?.isEditing && dist2 < DRAGGING_THRESHOLD / appState.zoom.value) {
      return false;
    }
    return true;
  }
  static addMidpoint(linearElementEditor, pointerCoords, app, snapToGrid, scene) {
    const elementsMap = scene.getNonDeletedElementsMap();
    const element = _LinearElementEditor.getElement(
      linearElementEditor.elementId,
      elementsMap
    );
    if (!element) {
      return;
    }
    const { segmentMidpoint } = linearElementEditor.initialState;
    const ret = {
      pointerDownState: linearElementEditor.initialState,
      selectedPointsIndices: linearElementEditor.selectedPointsIndices
    };
    const midpoint2 = _LinearElementEditor.createPointAt(
      element,
      elementsMap,
      pointerCoords.x,
      pointerCoords.y,
      snapToGrid && !isElbowArrow(element) ? app.getEffectiveGridSize() : null
    );
    const points = [
      ...element.points.slice(0, segmentMidpoint.index),
      midpoint2,
      ...element.points.slice(segmentMidpoint.index)
    ];
    scene.mutateElement(element, { points });
    ret.pointerDownState = {
      ...linearElementEditor.initialState,
      segmentMidpoint: {
        ...linearElementEditor.initialState.segmentMidpoint,
        added: true
      },
      lastClickedPoint: segmentMidpoint.index
    };
    ret.selectedPointsIndices = [segmentMidpoint.index];
    return ret;
  }
  static _updatePoints(element, scene, nextPoints, offsetX, offsetY, otherUpdates, options) {
    if (isElbowArrow(element)) {
      const updates = {};
      if (otherUpdates?.startBinding !== void 0) {
        updates.startBinding = otherUpdates.startBinding;
      }
      if (otherUpdates?.endBinding !== void 0) {
        updates.endBinding = otherUpdates.endBinding;
      }
      updates.points = Array.from(nextPoints);
      scene.mutateElement(element, updates, {
        informMutation: true,
        isDragging: options?.isDragging ?? false,
        isBindingEnabled: options?.isBindingEnabled,
        isMidpointSnappingEnabled: options?.isMidpointSnappingEnabled,
        startInside: options?.startInside,
        endInside: options?.endInside
      });
    } else {
      const nextCoords = getElementPointsCoords(element, nextPoints);
      const prevCoords = getElementPointsCoords(element, element.points);
      const nextCenterX = (nextCoords[0] + nextCoords[2]) / 2;
      const nextCenterY = (nextCoords[1] + nextCoords[3]) / 2;
      const prevCenterX = (prevCoords[0] + prevCoords[2]) / 2;
      const prevCenterY = (prevCoords[1] + prevCoords[3]) / 2;
      const dX = prevCenterX - nextCenterX;
      const dY = prevCenterY - nextCenterY;
      const rotatedOffset = pointRotateRads(
        pointFrom(offsetX, offsetY),
        pointFrom(dX, dY),
        element.angle
      );
      scene.mutateElement(element, {
        ...otherUpdates,
        points: nextPoints,
        x: element.x + rotatedOffset[0],
        y: element.y + rotatedOffset[1]
      });
    }
  }
  static _getShiftLockedDelta(element, elementsMap, referencePoint, scenePointer, gridSize, customLineAngle) {
    const referencePointCoords = _LinearElementEditor.getPointGlobalCoordinates(
      element,
      referencePoint,
      elementsMap
    );
    if (isElbowArrow(element)) {
      return [
        scenePointer[0] - referencePointCoords[0],
        scenePointer[1] - referencePointCoords[1]
      ];
    }
    const [gridX, gridY] = getGridPoint(
      scenePointer[0],
      scenePointer[1],
      gridSize
    );
    const { width, height } = getLockedLinearCursorAlignSize(
      referencePointCoords[0],
      referencePointCoords[1],
      gridX,
      gridY,
      customLineAngle
    );
    return pointRotateRads(
      pointFrom(width, height),
      pointFrom(0, 0),
      -element.angle
    );
  }
  /**
   * The point a bound text label is centered on — the middle of the linear
   * element, whether that's an actual point or the midpoint of the middle
   * segment.
   */
  static getBoundTextElementCenter = (element, elementsMap) => {
    if (element.points.length % 2 === 1) {
      const index2 = Math.floor(element.points.length / 2);
      return _LinearElementEditor.getPointGlobalCoordinates(
        element,
        element.points[index2],
        elementsMap
      );
    }
    const index = element.points.length / 2 - 1;
    return _LinearElementEditor.getSegmentMidPoint(
      element,
      index + 1,
      elementsMap
    );
  };
  static handleBoundTextDragging(linearElementEditor, scene, pointerX, pointerY) {
    const elementsMap = scene.getNonDeletedElementsMap();
    const element = _LinearElementEditor.getElement(
      linearElementEditor.elementId,
      elementsMap
    );
    const boundTextElement = getBoundTextElement(element, elementsMap);
    if (!element || !isArrowElement(element) || !boundTextElement) {
      return null;
    }
    const pointerGlobalPoint = pointFrom(
      pointerX - linearElementEditor.pointerOffset.x,
      pointerY - linearElementEditor.pointerOffset.y
    );
    const labelPosition = _LinearElementEditor.getPathParameterAtPoint(
      element,
      pointerGlobalPoint,
      elementsMap
    );
    if (labelPosition === null) {
      return null;
    }
    const pathPoint = _LinearElementEditor.getPointAtPathParameter(
      element,
      labelPosition,
      elementsMap
    );
    if (!pathPoint) {
      return null;
    }
    scene.mutateElement(boundTextElement, {
      labelPosition,
      x: pathPoint[0] - boundTextElement.width / 2,
      y: pathPoint[1] - boundTextElement.height / 2
    });
    return {
      ...linearElementEditor,
      isDragging: true
    };
  }
  static getPathLength(element, elementsMap) {
    return getLinearElementPathMetrics(element, elementsMap).totalLength;
  }
  /** the path parameter (0-1) of the point on the path closest to `point` */
  static getPathParameterAtPoint(element, point, elementsMap) {
    const { segments, lengths, prefixSums, totalLength } = getLinearElementPathMetrics(element, elementsMap);
    if (segments.length === 0 || totalLength === 0) {
      return null;
    }
    let bestDistance = Infinity;
    let bestSegmentIndex = 0;
    let bestParameter = 0;
    for (let i = 0; i < segments.length; i++) {
      const { t, distance: distance3 } = pathSegmentClosestParameter(segments[i], point);
      if (distance3 < bestDistance) {
        bestDistance = distance3;
        bestSegmentIndex = i;
        bestParameter = t;
      }
    }
    const lengthWithinSegment = pathSegmentLengthAtParameter(
      segments[bestSegmentIndex],
      bestParameter,
      lengths[bestSegmentIndex]
    );
    return clamp(
      (prefixSums[bestSegmentIndex] + lengthWithinSegment) / totalLength,
      0,
      1
    );
  }
  static getPointAtPathParameter(container, pathParameter, elementsMap) {
    if (!Number.isFinite(pathParameter)) {
      return null;
    }
    const { segments, lengths, prefixSums, totalLength } = getLinearElementPathMetrics(container, elementsMap);
    if (segments.length === 0) {
      return null;
    }
    const targetLength = clamp(pathParameter, 0, 1) * totalLength;
    const found = segments.findIndex(
      (_, i2) => targetLength <= prefixSums[i2 + 1]
    );
    const i = found === -1 ? segments.length - 1 : found;
    const lengthFraction = lengths[i] === 0 ? 0 : clamp((targetLength - prefixSums[i]) / lengths[i], 0, 1);
    return pathSegmentPointAtLength(segments[i], lengthFraction, lengths[i]);
  }
  static getBoundTextElementPosition = (element, boundTextElement, elementsMap) => {
    const cached = BoundTextPositionCache.get(element);
    if (cached && cached.text === boundTextElement && cached.containerVersion === element.version && cached.textVersion === boundTextElement.version) {
      return cached.position;
    }
    const position = _LinearElementEditor.computeBoundTextElementPosition(
      element,
      boundTextElement,
      elementsMap
    );
    BoundTextPositionCache.set(element, {
      text: boundTextElement,
      containerVersion: element.version,
      textVersion: boundTextElement.version,
      position
    });
    return position;
  };
  static computeBoundTextElementPosition = (element, boundTextElement, elementsMap) => {
    if (element.points.length < 2) {
      return { x: boundTextElement.x, y: boundTextElement.y };
    }
    if (isArrowElement(element) && boundTextElement.labelPosition != null) {
      const pathPoint = _LinearElementEditor.getPointAtPathParameter(
        element,
        boundTextElement.labelPosition,
        elementsMap
      );
      if (pathPoint) {
        return {
          x: pathPoint[0] - boundTextElement.width / 2,
          y: pathPoint[1] - boundTextElement.height / 2
        };
      }
    }
    const center = _LinearElementEditor.getBoundTextElementCenter(
      element,
      elementsMap
    );
    return {
      x: center[0] - boundTextElement.width / 2,
      y: center[1] - boundTextElement.height / 2
    };
  };
  static getMinMaxXYWithBoundText = (element, elementsMap, elementBounds, boundTextElement) => {
    let [x1, y1, x2, y2] = elementBounds;
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const { x: boundTextX1, y: boundTextY1 } = _LinearElementEditor.getBoundTextElementPosition(
      element,
      boundTextElement,
      elementsMap
    );
    const boundTextX2 = boundTextX1 + boundTextElement.width;
    const boundTextY2 = boundTextY1 + boundTextElement.height;
    const centerPoint = pointFrom(cx, cy);
    const topLeftRotatedPoint = pointRotateRads(
      pointFrom(x1, y1),
      centerPoint,
      element.angle
    );
    const topRightRotatedPoint = pointRotateRads(
      pointFrom(x2, y1),
      centerPoint,
      element.angle
    );
    const counterRotateBoundTextTopLeft = pointRotateRads(
      pointFrom(boundTextX1, boundTextY1),
      centerPoint,
      -element.angle
    );
    const counterRotateBoundTextTopRight = pointRotateRads(
      pointFrom(boundTextX2, boundTextY1),
      centerPoint,
      -element.angle
    );
    const counterRotateBoundTextBottomLeft = pointRotateRads(
      pointFrom(boundTextX1, boundTextY2),
      centerPoint,
      -element.angle
    );
    const counterRotateBoundTextBottomRight = pointRotateRads(
      pointFrom(boundTextX2, boundTextY2),
      centerPoint,
      -element.angle
    );
    if (topLeftRotatedPoint[0] < topRightRotatedPoint[0] && topLeftRotatedPoint[1] >= topRightRotatedPoint[1]) {
      x1 = Math.min(x1, counterRotateBoundTextBottomLeft[0]);
      x2 = Math.max(
        x2,
        Math.max(
          counterRotateBoundTextTopRight[0],
          counterRotateBoundTextBottomRight[0]
        )
      );
      y1 = Math.min(y1, counterRotateBoundTextTopLeft[1]);
      y2 = Math.max(y2, counterRotateBoundTextBottomRight[1]);
    } else if (topLeftRotatedPoint[0] >= topRightRotatedPoint[0] && topLeftRotatedPoint[1] > topRightRotatedPoint[1]) {
      x1 = Math.min(x1, counterRotateBoundTextBottomRight[0]);
      x2 = Math.max(
        x2,
        Math.max(
          counterRotateBoundTextTopLeft[0],
          counterRotateBoundTextTopRight[0]
        )
      );
      y1 = Math.min(y1, counterRotateBoundTextBottomLeft[1]);
      y2 = Math.max(y2, counterRotateBoundTextTopRight[1]);
    } else if (topLeftRotatedPoint[0] >= topRightRotatedPoint[0]) {
      x1 = Math.min(x1, counterRotateBoundTextTopRight[0]);
      x2 = Math.max(x2, counterRotateBoundTextBottomLeft[0]);
      y1 = Math.min(y1, counterRotateBoundTextBottomRight[1]);
      y2 = Math.max(y2, counterRotateBoundTextTopLeft[1]);
    } else if (topLeftRotatedPoint[1] <= topRightRotatedPoint[1]) {
      x1 = Math.min(
        x1,
        Math.min(
          counterRotateBoundTextTopRight[0],
          counterRotateBoundTextTopLeft[0]
        )
      );
      x2 = Math.max(x2, counterRotateBoundTextBottomRight[0]);
      y1 = Math.min(y1, counterRotateBoundTextTopRight[1]);
      y2 = Math.max(y2, counterRotateBoundTextBottomLeft[1]);
    }
    return [x1, y1, x2, y2, cx, cy];
  };
  static getElementAbsoluteCoords = (element, elementsMap, includeBoundText = false) => {
    const shape = ShapeCache.generateElementShape(element, null);
    const ops = getCurvePathOps(shape[0]);
    const [minX, minY, maxX, maxY] = getMinMaxXYFromCurvePathOps(ops);
    const x1 = minX + element.x;
    const y1 = minY + element.y;
    const x2 = maxX + element.x;
    const y2 = maxY + element.y;
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const boundTextElement = includeBoundText && getBoundTextElement(element, elementsMap);
    if (boundTextElement) {
      return _LinearElementEditor.getMinMaxXYWithBoundText(
        element,
        elementsMap,
        [x1, y1, x2, y2],
        boundTextElement
      );
    }
    return [x1, y1, x2, y2, cx, cy];
  };
  static moveFixedSegment(linearElement, index, x, y, scene) {
    const elementsMap = scene.getNonDeletedElementsMap();
    const element = _LinearElementEditor.getElement(
      linearElement.elementId,
      elementsMap
    );
    if (!element || !isElbowArrow(element)) {
      return linearElement;
    }
    if (index && index > 0 && index < element.points.length) {
      const isHorizontal = headingIsHorizontal(
        vectorToHeading(
          vectorFromPoint(element.points[index], element.points[index - 1])
        )
      );
      const fixedSegments = (element.fixedSegments ?? []).reduce(
        (segments, s) => {
          segments[s.index] = s;
          return segments;
        },
        {}
      );
      fixedSegments[index] = {
        index,
        start: pointFrom(
          !isHorizontal ? x - element.x : element.points[index - 1][0],
          isHorizontal ? y - element.y : element.points[index - 1][1]
        ),
        end: pointFrom(
          !isHorizontal ? x - element.x : element.points[index][0],
          isHorizontal ? y - element.y : element.points[index][1]
        )
      };
      const nextFixedSegments = Object.values(fixedSegments).sort(
        (a2, b2) => a2.index - b2.index
      );
      const offset = nextFixedSegments.map((segment) => segment.index).reduce((count, idx) => idx < index ? count + 1 : count, 0);
      scene.mutateElement(element, {
        fixedSegments: nextFixedSegments
      });
      const point = pointFrom(
        element.x + (element.fixedSegments[offset].start[0] + element.fixedSegments[offset].end[0]) / 2,
        element.y + (element.fixedSegments[offset].start[1] + element.fixedSegments[offset].end[1]) / 2
      );
      return {
        ...linearElement,
        segmentMidPointHoveredCoords: point,
        initialState: {
          ...linearElement.initialState,
          segmentMidpoint: {
            added: false,
            index: element.fixedSegments[offset].index,
            value: point
          }
        }
      };
    }
    return linearElement;
  }
  static deleteFixedSegment(element, scene, index) {
    scene.mutateElement(element, {
      fixedSegments: element.fixedSegments?.filter(
        (segment) => segment.index !== index
      )
    });
  }
};
var normalizeSelectedPoints = (points) => {
  let nextPoints = [
    ...new Set(points.filter((p) => p !== null && p !== -1))
  ];
  nextPoints = nextPoints.sort((a2, b2) => a2 - b2);
  return nextPoints.length ? nextPoints : null;
};
var pointDraggingUpdates = (selectedPointsIndices, deltaX, deltaY, scenePointerX, scenePointerY, elementsMap, element, elements, app, angleLocked, altKey, linearElementEditor) => {
  const naiveDraggingPoints = new Map(
    selectedPointsIndices.map((pointIndex) => {
      const point = element.points[pointIndex] ?? element.points.at(-1);
      return [
        pointIndex,
        {
          point: pointFrom(point[0] + deltaX, point[1] + deltaY),
          isDragging: true
        }
      ];
    })
  );
  if (!isArrowElement(element)) {
    return {
      positions: naiveDraggingPoints
    };
  }
  const startIsDragged = selectedPointsIndices.includes(0);
  const endIsDragged = selectedPointsIndices.includes(
    element.points.length - 1
  );
  const { start, end } = getBindingStrategyForDraggingBindingElementEndpoints(
    element,
    naiveDraggingPoints,
    scenePointerX,
    scenePointerY,
    elementsMap,
    elements,
    app.state,
    {
      newArrow: !!app.state.newElement,
      angleLocked,
      altKey,
      gridSize: app.getEffectiveGridSize()
    }
  );
  if (isElbowArrow(element)) {
    const draggedStrategy = startIsDragged ? start : endIsDragged ? end : null;
    const suggestedBindingElement = draggedStrategy?.element ?? null;
    const isInside = draggedStrategy?.mode === "inside";
    return {
      positions: naiveDraggingPoints,
      updates: {
        suggestedBinding: suggestedBindingElement ? {
          element: suggestedBindingElement,
          inside: isInside,
          midPoint: app.state.isMidpointSnappingEnabled && !isInside ? getSnapOutlineMidPoint(
            pointFrom(
              scenePointerX - linearElementEditor.pointerOffset.x,
              scenePointerY - linearElementEditor.pointerOffset.y
            ),
            suggestedBindingElement,
            elementsMap,
            app.state.zoom,
            element
          ) : void 0
        } : null
      },
      // Elbow arrows are only bound on drop, so the routing is told whether
      // the dragged end binds inside (and whether a temporarily inside-bound
      // start has reverted to orbiting once the cursor leaves its shape)
      inside: startIsDragged ? { startInside: isInside } : endIsDragged ? {
        ...start.mode === "orbit" ? { startInside: false } : void 0,
        endInside: isInside
      } : void 0,
      hit: suggestedBindingElement
    };
  }
  if (!startIsDragged && !endIsDragged) {
    const nextArrow2 = {
      ...element,
      points: element.points.map((p, idx) => {
        return naiveDraggingPoints.get(idx)?.point ?? p;
      })
    };
    const positions = new Map(naiveDraggingPoints);
    if (element.startBinding) {
      const startBindable2 = elementsMap.get(element.startBinding.elementId);
      if (startBindable2) {
        const startPoint = updateBoundPoint(
          nextArrow2,
          "startBinding",
          element.startBinding,
          startBindable2,
          elementsMap
        ) ?? null;
        if (startPoint) {
          positions.set(0, { point: startPoint, isDragging: true });
        }
      }
    }
    if (element.endBinding) {
      const endBindable2 = elementsMap.get(element.endBinding.elementId);
      if (endBindable2) {
        const endPoint = updateBoundPoint(
          nextArrow2,
          "endBinding",
          element.endBinding,
          endBindable2,
          elementsMap
        ) ?? null;
        if (endPoint) {
          positions.set(element.points.length - 1, {
            point: endPoint,
            isDragging: true
          });
        }
      }
    }
    return {
      positions
    };
  }
  if (startIsDragged === endIsDragged) {
    return {
      positions: naiveDraggingPoints
    };
  }
  const updates = {
    suggestedBinding: null
  };
  if (start.mode === null) {
    updates.startBinding = null;
  } else if (start.mode) {
    updates.startBinding = {
      elementId: start.element.id,
      mode: start.mode,
      ...calculateFixedPointForNonElbowArrowBinding(
        element,
        start.element,
        "start",
        elementsMap,
        start.focusPoint
      )
    };
    if (startIsDragged && (updates.startBinding.mode === "orbit" || !getFeatureFlag("COMPLEX_BINDINGS"))) {
      updates.suggestedBinding = start.element ? {
        element: start.element,
        midPoint: getSnapOutlineMidPoint(
          pointFrom(
            scenePointerX - linearElementEditor.pointerOffset.x,
            scenePointerY - linearElementEditor.pointerOffset.y
          ),
          start.element,
          elementsMap,
          app.state.zoom,
          element
        )
      } : null;
    }
  } else if (startIsDragged) {
    updates.suggestedBinding = app.state.suggestedBinding;
  }
  if (end.mode === null) {
    updates.endBinding = null;
  } else if (end.mode) {
    updates.endBinding = {
      elementId: end.element.id,
      mode: end.mode,
      ...calculateFixedPointForNonElbowArrowBinding(
        element,
        end.element,
        "end",
        elementsMap,
        end.focusPoint
      )
    };
    if (endIsDragged && (updates.endBinding.mode === "orbit" || !getFeatureFlag("COMPLEX_BINDINGS"))) {
      updates.suggestedBinding = end.element ? {
        element: end.element,
        midPoint: getSnapOutlineMidPoint(
          pointFrom(
            scenePointerX - linearElementEditor.pointerOffset.x,
            scenePointerY - linearElementEditor.pointerOffset.y
          ),
          end.element,
          elementsMap,
          app.state.zoom,
          element
        )
      } : null;
    }
  } else if (endIsDragged) {
    updates.suggestedBinding = app.state.suggestedBinding;
  }
  const offsetStartLocalPoint = startIsDragged ? pointFrom(
    element.points[0][0] + deltaX,
    element.points[0][1] + deltaY
  ) : element.points[0];
  const offsetEndLocalPoint = endIsDragged ? pointFrom(
    element.points[element.points.length - 1][0] + deltaX,
    element.points[element.points.length - 1][1] + deltaY
  ) : element.points[element.points.length - 1];
  const nextArrow = {
    ...element,
    points: [
      offsetStartLocalPoint,
      ...element.points.slice(1, -1),
      offsetEndLocalPoint
    ],
    startBinding: updates.startBinding === void 0 ? element.startBinding : updates.startBinding === null ? null : updates.startBinding,
    endBinding: updates.endBinding === void 0 ? element.endBinding : updates.endBinding === null ? null : updates.endBinding
  };
  const startIsDraggingOverEndElement = element.endBinding && nextArrow.startBinding && startIsDragged && nextArrow.startBinding.elementId === element.endBinding.elementId;
  const endIsDraggingOverStartElement = element.startBinding && nextArrow.endBinding && endIsDragged && element.startBinding.elementId === nextArrow.endBinding.elementId;
  const endBindable = nextArrow.endBinding ? end.element ?? elementsMap.get(
    nextArrow.endBinding.elementId
  ) : null;
  const endLocalPoint = endIsDraggingOverStartElement && app.state.bindMode !== "inside" && getFeatureFlag("COMPLEX_BINDINGS") ? nextArrow.points[0] : endBindable ? updateBoundPoint(
    nextArrow,
    "endBinding",
    nextArrow.endBinding,
    endBindable,
    elementsMap,
    endIsDragged
  ) || nextArrow.points[nextArrow.points.length - 1] : nextArrow.points[nextArrow.points.length - 1];
  nextArrow.points[nextArrow.points.length - 1] = endLocalPoint;
  const startBindable = nextArrow.startBinding ? start.element ?? elementsMap.get(
    nextArrow.startBinding.elementId
  ) : null;
  const startLocalPoint = endIsDraggingOverStartElement && getFeatureFlag("COMPLEX_BINDINGS") ? nextArrow.points[0] : startIsDraggingOverEndElement && app.state.bindMode !== "inside" && getFeatureFlag("COMPLEX_BINDINGS") ? endLocalPoint : startBindable ? updateBoundPoint(
    nextArrow,
    "startBinding",
    nextArrow.startBinding,
    startBindable,
    elementsMap,
    startIsDragged
  ) || nextArrow.points[0] : nextArrow.points[0];
  const endChanged = !(endIsDraggingOverStartElement && app.state.bindMode !== "inside" && getFeatureFlag("COMPLEX_BINDINGS")) && !!endBindable;
  const startChanged = pointDistance(startLocalPoint, nextArrow.points[0]) !== 0;
  const indicesSet = new Set(selectedPointsIndices);
  if (startBindable && startChanged) {
    indicesSet.add(0);
  }
  if (endBindable && endChanged) {
    indicesSet.add(element.points.length - 1);
  }
  const indices = Array.from(indicesSet);
  return {
    updates,
    positions: new Map(
      indices.map((idx) => {
        return [
          idx,
          idx === 0 ? {
            point: startLocalPoint,
            isDragging: true
          } : idx === element.points.length - 1 ? {
            point: endLocalPoint,
            isDragging: true
          } : naiveDraggingPoints.get(idx)
        ];
      })
    ),
    hit: startIsDragged ? start.element : end.element
  };
};
var determineCustomLinearAngle = (pivotPoint, draggedPoint) => Math.atan2(draggedPoint[1] - pivotPoint[1], draggedPoint[0] - pivotPoint[0]);
var LinearElementPathMetricsCache = /* @__PURE__ */ new WeakMap();
function getLinearElementPathMetrics(element, elementsMap) {
  const cached = LinearElementPathMetricsCache.get(element);
  if (cached) {
    if (cached.version === element.version) {
      return cached.metrics;
    }
    LinearElementPathMetricsCache.delete(element);
  }
  const segments = getLinearElementPathSegments(element, elementsMap);
  const lengths = segments.map(pathSegmentLength);
  const prefixSums = new Array(lengths.length + 1);
  prefixSums[0] = 0;
  for (let i = 0; i < lengths.length; i++) {
    prefixSums[i + 1] = prefixSums[i] + lengths[i];
  }
  const metrics = {
    segments,
    lengths,
    prefixSums,
    totalLength: prefixSums[lengths.length]
  };
  LinearElementPathMetricsCache.set(element, {
    version: element.version,
    metrics
  });
  return metrics;
}
var pathSegmentLength = (segment) => isCurve(segment) ? curveLength(segment) : pointDistance(segment[0], segment[1]);
var pathSegmentClosestParameter = (segment, point) => {
  if (isCurve(segment)) {
    const t2 = curveClosestParameter(segment, point);
    return { t: t2, distance: pointDistance(point, bezierEquation(segment, t2)) };
  }
  const t = lineSegmentClosestParameter(point, segment);
  return { t, distance: pointDistance(point, lineSegmentPointAt(segment, t)) };
};
var pathSegmentLengthAtParameter = (segment, t, segmentLength) => isCurve(segment) ? curveLengthAtParameter(segment, t) : t * segmentLength;
var pathSegmentPointAtLength = (segment, fraction, segmentLength) => isCurve(segment) ? curvePointAtLength(segment, fraction, segmentLength) : lineSegmentPointAt(segment, fraction);

// packages/element/src/frame.ts
init_define_import_meta_env();

// packages/element/src/selection.ts
init_define_import_meta_env();

// packages/element/src/viewport.ts
init_define_import_meta_env();

// packages/element/src/frameChildren.ts
init_define_import_meta_env();
var getFrameChildren = (allElements, frameId) => {
  const frameChildren = [];
  for (const element of allElements.values()) {
    if (element.frameId === frameId) {
      frameChildren.push(element);
    }
  }
  return frameChildren;
};

// packages/element/src/selection.ts
var isSomeElementSelected = function() {
  let lastElements = null;
  let lastSelectedElementIds = null;
  let isSelected = null;
  const ret = (elements, appState) => {
    if (isSelected != null && elements === lastElements && appState.selectedElementIds === lastSelectedElementIds) {
      return isSelected;
    }
    isSelected = elements.some(
      (element) => appState.selectedElementIds[element.id]
    );
    lastElements = elements;
    lastSelectedElementIds = appState.selectedElementIds;
    return isSelected;
  };
  ret.clearCache = () => {
    lastElements = null;
    lastSelectedElementIds = null;
    isSelected = null;
  };
  return ret;
}();
var getSelectedElements = (elements, appState, opts) => {
  const addedElements = /* @__PURE__ */ new Set();
  const selectedElements = [];
  for (const element of elements.values()) {
    if (appState.selectedElementIds[element.id]) {
      if (isNonDeletedElement(element)) {
        selectedElements.push(element);
        addedElements.add(element.id);
      } else {
        console.error(
          "[NONDELETED][INVARIANT] getSelectedElements skipping deleted selected element which should not be in the selection"
        );
      }
      continue;
    }
    if (opts?.includeBoundTextElement && isBoundToContainer(element) && isNonDeletedElement(element) && appState.selectedElementIds[element?.containerId]) {
      selectedElements.push(element);
      addedElements.add(element.id);
      continue;
    }
  }
  if (opts?.includeElementsInFrames) {
    const elementsToInclude = [];
    selectedElements.forEach((element) => {
      if (isFrameLikeElement(element)) {
        getFrameChildren(elements, element.id).forEach(
          (e) => !addedElements.has(e.id) && elementsToInclude.push(e)
        );
      }
      elementsToInclude.push(element);
    });
    return elementsToInclude;
  }
  return selectedElements;
};

// packages/element/src/groups.ts
init_define_import_meta_env();
var isElementInGroup = (element, groupId) => element.groupIds.includes(groupId);
var getElementsInGroup = (elements, groupId) => {
  const elementsInGroup = [];
  for (const element of elements.values()) {
    if (isElementInGroup(element, groupId)) {
      elementsInGroup.push(element);
    }
  }
  return elementsInGroup;
};

// packages/element/src/fractionalIndex.ts
init_define_import_meta_env();

// packages/fractional-indexing/src/index.ts
init_define_import_meta_env();
var BASE_62_DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
function midpoint(a2, b2, digits) {
  const zero = digits[0];
  if (b2 != null && a2 >= b2) {
    throw new Error(`${a2} >= ${b2}`);
  }
  if (a2.slice(-1) === zero || b2 && b2.slice(-1) === zero) {
    throw new Error("trailing zero");
  }
  if (b2) {
    let n = 0;
    while ((a2[n] || zero) === b2[n]) {
      n++;
    }
    if (n > 0) {
      return b2.slice(0, n) + midpoint(a2.slice(n), b2.slice(n), digits);
    }
  }
  const digitA = a2 ? digits.indexOf(a2[0]) : 0;
  const digitB = b2 != null ? digits.indexOf(b2[0]) : digits.length;
  if (digitB - digitA > 1) {
    const midDigit = Math.round(0.5 * (digitA + digitB));
    return digits[midDigit];
  }
  if (b2 && b2.length > 1) {
    return b2.slice(0, 1);
  }
  return digits[digitA] + midpoint(a2.slice(1), null, digits);
}
function validateInteger(int) {
  if (int.length !== getIntegerLength(int[0])) {
    throw new Error(`invalid integer part of order key: ${int}`);
  }
}
function getIntegerLength(head) {
  if (head >= "a" && head <= "z") {
    return head.charCodeAt(0) - "a".charCodeAt(0) + 2;
  } else if (head >= "A" && head <= "Z") {
    return "Z".charCodeAt(0) - head.charCodeAt(0) + 2;
  }
  throw new Error(`invalid order key head: ${head}`);
}
function getIntegerPart(key) {
  const integerPartLength = getIntegerLength(key[0]);
  if (integerPartLength > key.length) {
    throw new Error(`invalid order key: ${key}`);
  }
  return key.slice(0, integerPartLength);
}
function validateOrderKey(key, digits = BASE_62_DIGITS) {
  const validChars = key.split("").every((char) => digits.includes(char));
  if (key === `A${digits[0].repeat(26)}` || !validChars) {
    throw new Error(`invalid order key: ${key}`);
  }
  const i = getIntegerPart(key);
  const f = key.slice(i.length);
  if (f.slice(-1) === digits[0]) {
    throw new Error(`invalid order key: ${key}`);
  }
}
function incrementInteger(x, digits) {
  validateInteger(x);
  const [head, ...digs] = x.split("");
  let carry = true;
  for (let i = digs.length - 1; carry && i >= 0; i--) {
    const d = digits.indexOf(digs[i]) + 1;
    if (d === digits.length) {
      digs[i] = digits[0];
    } else {
      digs[i] = digits[d];
      carry = false;
    }
  }
  if (carry) {
    if (head === "Z") {
      return `a${digits[0]}`;
    }
    if (head === "z") {
      return null;
    }
    const h = String.fromCharCode(head.charCodeAt(0) + 1);
    if (h > "a") {
      digs.push(digits[0]);
    } else {
      digs.pop();
    }
    return h + digs.join("");
  }
  return head + digs.join("");
}
function decrementInteger(x, digits) {
  validateInteger(x);
  const [head, ...digs] = x.split("");
  let borrow = true;
  for (let i = digs.length - 1; borrow && i >= 0; i--) {
    const d = digits.indexOf(digs[i]) - 1;
    if (d === -1) {
      digs[i] = digits.slice(-1);
    } else {
      digs[i] = digits[d];
      borrow = false;
    }
  }
  if (borrow) {
    if (head === "a") {
      return `Z${digits.slice(-1)}`;
    }
    if (head === "A") {
      return null;
    }
    const h = String.fromCharCode(head.charCodeAt(0) - 1);
    if (h < "Z") {
      digs.push(digits.slice(-1));
    } else {
      digs.pop();
    }
    return h + digs.join("");
  }
  return head + digs.join("");
}
function generateKeyBetween(a2, b2, digits = BASE_62_DIGITS) {
  if (a2 != null) {
    validateOrderKey(a2, digits);
  }
  if (b2 != null) {
    validateOrderKey(b2, digits);
  }
  if (a2 != null && b2 != null && a2 >= b2) {
    throw new Error(`${a2} >= ${b2}`);
  }
  if (a2 == null) {
    if (b2 == null) {
      return `a${digits[0]}`;
    }
    const ib2 = getIntegerPart(b2);
    const fb2 = b2.slice(ib2.length);
    if (ib2 === `A${digits[0].repeat(26)}`) {
      return ib2 + midpoint("", fb2, digits);
    }
    if (ib2 < b2) {
      return ib2;
    }
    const res = decrementInteger(ib2, digits);
    if (res == null) {
      throw new Error("cannot decrement any more");
    }
    return res;
  }
  if (b2 == null) {
    const ia2 = getIntegerPart(a2);
    const fa2 = a2.slice(ia2.length);
    const i2 = incrementInteger(ia2, digits);
    return i2 == null ? ia2 + midpoint(fa2, null, digits) : i2;
  }
  const ia = getIntegerPart(a2);
  const fa = a2.slice(ia.length);
  const ib = getIntegerPart(b2);
  const fb = b2.slice(ib.length);
  if (ia === ib) {
    return ia + midpoint(fa, fb, digits);
  }
  const i = incrementInteger(ia, digits);
  if (i == null) {
    throw new Error("cannot increment any more");
  }
  if (i < b2) {
    return i;
  }
  return ia + midpoint(fa, null, digits);
}
function generateNKeysBetween(a2, b2, n, digits = BASE_62_DIGITS) {
  if (n === 0) {
    return [];
  }
  if (n === 1) {
    return [generateKeyBetween(a2, b2, digits)];
  }
  if (b2 == null) {
    let c2 = generateKeyBetween(a2, b2, digits);
    const result = [c2];
    for (let i = 0; i < n - 1; i++) {
      c2 = generateKeyBetween(c2, b2, digits);
      result.push(c2);
    }
    return result;
  }
  if (a2 == null) {
    let c2 = generateKeyBetween(a2, b2, digits);
    const result = [c2];
    for (let i = 0; i < n - 1; i++) {
      c2 = generateKeyBetween(a2, c2, digits);
      result.push(c2);
    }
    result.reverse();
    return result;
  }
  const mid = Math.floor(n / 2);
  const c = generateKeyBetween(a2, b2, digits);
  return [
    ...generateNKeysBetween(a2, c, mid, digits),
    c,
    ...generateNKeysBetween(c, b2, n - mid - 1, digits)
  ];
}

// packages/element/src/fractionalIndex.ts
var InvalidFractionalIndexError = class extends Error {
  code = "ELEMENT_HAS_INVALID_INDEX";
};
var validateFractionalIndices = (elements, {
  shouldThrow = false,
  includeBoundTextValidation = false,
  ignoreLogs,
  reconciliationContext
}) => {
  const errorMessages = [];
  const stringifyElement = (element) => `${element?.index}:${element?.id}:${element?.type}:${element?.isDeleted}:${element?.version}:${element?.versionNonce}`;
  const elementsMap = includeBoundTextValidation ? arrayToMap(elements) : null;
  const indices = elements.map((x) => x.index);
  for (const [i, index] of indices.entries()) {
    const predecessorIndex = indices[i - 1];
    const successorIndex = indices[i + 1];
    if (!isValidFractionalIndex(index, predecessorIndex, successorIndex)) {
      errorMessages.push(
        `Fractional indices invariant has been compromised: "${stringifyElement(
          elements[i - 1]
        )}", "${stringifyElement(elements[i])}", "${stringifyElement(
          elements[i + 1]
        )}"`
      );
    }
    if (includeBoundTextValidation && elementsMap && hasBoundTextElement(elements[i]) && isNonDeletedElement(elements[i])) {
      const container = elements[i];
      const boundTextElementId = getBoundTextElementId(container);
      const text = boundTextElementId ? elementsMap.get(boundTextElementId) : null;
      if (text && isNonDeletedElement(text) && text.index <= container.index) {
        errorMessages.push(
          `Fractional indices invariant for bound elements has been compromised: "${stringifyElement(
            text
          )}", "${stringifyElement(container)}"`
        );
      }
    }
  }
  if (errorMessages.length) {
    const error = new InvalidFractionalIndexError();
    const additionalContext = [];
    if (reconciliationContext) {
      additionalContext.push("Additional reconciliation context:");
      additionalContext.push(
        reconciliationContext.localElements.map((x) => stringifyElement(x))
      );
      additionalContext.push(
        reconciliationContext.remoteElements.map((x) => stringifyElement(x))
      );
    }
    if (!ignoreLogs) {
      console.error(
        errorMessages.join("\n\n"),
        error.stack,
        elements.map((x) => stringifyElement(x)),
        ...additionalContext
      );
    }
    if (shouldThrow) {
      throw error;
    }
  }
};
var syncMovedIndices = (elements, movedElements) => {
  try {
    const elementsMap = arrayToMap(elements);
    const indicesGroups = getMovedIndicesGroups(elements, movedElements);
    const elementsUpdates = generateIndices(elements, indicesGroups);
    const elementsCandidates = elements.map((x) => {
      const elementUpdates = elementsUpdates.get(x);
      if (elementUpdates) {
        return { ...x, index: elementUpdates.index };
      }
      return x;
    });
    validateFractionalIndices(
      elementsCandidates,
      // we don't autofix invalid bound text indices, hence don't include it in the validation
      {
        includeBoundTextValidation: false,
        shouldThrow: true,
        ignoreLogs: true
      }
    );
    for (const [element, { index }] of elementsUpdates) {
      mutateElement(element, elementsMap, { index });
    }
  } catch (e) {
    syncInvalidIndices(elements);
  }
  return elements;
};
var syncInvalidIndices = (elements) => {
  const elementsMap = arrayToMap(elements);
  const indicesGroups = getInvalidIndicesGroups(elements);
  const elementsUpdates = generateIndices(elements, indicesGroups);
  for (const [element, { index }] of elementsUpdates) {
    mutateElement(element, elementsMap, { index });
  }
  return elements;
};
var getMovedIndicesGroups = (elements, movedElements) => {
  const indicesGroups = [];
  let i = 0;
  while (i < elements.length) {
    if (movedElements.has(elements[i].id)) {
      const indicesGroup = [i - 1, i];
      while (++i < elements.length) {
        if (!movedElements.has(elements[i].id)) {
          break;
        }
        indicesGroup.push(i);
      }
      indicesGroup.push(i);
      indicesGroups.push(indicesGroup);
    } else {
      i++;
    }
  }
  return indicesGroups;
};
var getInvalidIndicesGroups = (elements) => {
  const indicesGroups = [];
  let lowerBound = void 0;
  let upperBound = void 0;
  let lowerBoundIndex = -1;
  let upperBoundIndex = 0;
  const getLowerBound = (index) => {
    const lowerBound2 = elements[lowerBoundIndex] ? elements[lowerBoundIndex].index : void 0;
    const candidate = elements[index - 1]?.index;
    if (!lowerBound2 && candidate || // first lowerBound
    lowerBound2 && candidate && candidate > lowerBound2) {
      return [candidate, index - 1];
    }
    return [lowerBound2, lowerBoundIndex];
  };
  const getUpperBound = (index) => {
    const upperBound2 = elements[upperBoundIndex] ? elements[upperBoundIndex].index : void 0;
    if (upperBound2 && index < upperBoundIndex) {
      return [upperBound2, upperBoundIndex];
    }
    let i2 = upperBoundIndex;
    while (++i2 < elements.length) {
      const candidate = elements[i2]?.index;
      if (!upperBound2 && candidate || // first upperBound
      upperBound2 && candidate && candidate > upperBound2) {
        return [candidate, i2];
      }
    }
    return [void 0, i2];
  };
  let i = 0;
  while (i < elements.length) {
    const current = elements[i].index;
    [lowerBound, lowerBoundIndex] = getLowerBound(i);
    [upperBound, upperBoundIndex] = getUpperBound(i);
    if (!isValidFractionalIndex(current, lowerBound, upperBound)) {
      const indicesGroup = [lowerBoundIndex, i];
      while (++i < elements.length) {
        const current2 = elements[i].index;
        const [nextLowerBound, nextLowerBoundIndex] = getLowerBound(i);
        const [nextUpperBound, nextUpperBoundIndex] = getUpperBound(i);
        if (isValidFractionalIndex(current2, nextLowerBound, nextUpperBound)) {
          break;
        }
        [lowerBound, lowerBoundIndex] = [nextLowerBound, nextLowerBoundIndex];
        [upperBound, upperBoundIndex] = [nextUpperBound, nextUpperBoundIndex];
        indicesGroup.push(i);
      }
      indicesGroup.push(upperBoundIndex);
      indicesGroups.push(indicesGroup);
    } else {
      i++;
    }
  }
  return indicesGroups;
};
var isValidFractionalIndex = (index, predecessor, successor) => {
  if (!index) {
    return false;
  }
  try {
    validateOrderKey(index);
  } catch {
    return false;
  }
  if (predecessor && successor) {
    return predecessor < index && index < successor;
  }
  if (!predecessor && successor) {
    return index < successor;
  }
  if (predecessor && !successor) {
    return predecessor < index;
  }
  return !!index;
};
var generateIndices = (elements, indicesGroups) => {
  const elementsUpdates = /* @__PURE__ */ new Map();
  for (const indices of indicesGroups) {
    const lowerBoundIndex = indices.shift();
    const upperBoundIndex = indices.pop();
    const fractionalIndices = generateNKeysBetween(
      elements[lowerBoundIndex]?.index,
      elements[upperBoundIndex]?.index,
      indices.length
    );
    for (let i = 0; i < indices.length; i++) {
      const element = elements[indices[i]];
      elementsUpdates.set(element, {
        index: fractionalIndices[i]
      });
    }
  }
  return elementsUpdates;
};

// packages/element/src/bounds.ts
var ElementBounds = class _ElementBounds {
  static boundsCache = /* @__PURE__ */ new WeakMap();
  static nonRotatedBoundsCache = /* @__PURE__ */ new WeakMap();
  static getBounds(element, elementsMap, nonRotated = false) {
    const cachedBounds = nonRotated && element.angle !== 0 ? _ElementBounds.nonRotatedBoundsCache.get(element) : _ElementBounds.boundsCache.get(element);
    if (cachedBounds?.version && cachedBounds.version === element.version && // we don't invalidate cache when we update containers and not labels,
    // which is causing problems down the line. Fix TBA.
    !isBoundToContainer(element)) {
      return cachedBounds.bounds;
    }
    if (nonRotated && element.angle !== 0) {
      const nonRotatedBounds = _ElementBounds.calculateBounds(
        {
          ...element,
          angle: 0
        },
        elementsMap
      );
      _ElementBounds.nonRotatedBoundsCache.set(element, {
        version: element.version,
        bounds: nonRotatedBounds
      });
      return nonRotatedBounds;
    }
    const bounds = _ElementBounds.calculateBounds(element, elementsMap);
    _ElementBounds.boundsCache.set(element, {
      version: element.version,
      bounds
    });
    return bounds;
  }
  static calculateBounds(element, elementsMap) {
    let bounds;
    const [x1, y1, x2, y2, cx, cy] = getElementAbsoluteCoords(
      element,
      elementsMap
    );
    if (isFreeDrawElement(element)) {
      const [minX, minY, maxX, maxY] = getBoundsFromPoints(
        element.points.map(
          ([x, y]) => pointRotateRads(
            pointFrom(x, y),
            pointFrom(cx - element.x, cy - element.y),
            element.angle
          )
        )
      );
      return [
        minX + element.x,
        minY + element.y,
        maxX + element.x,
        maxY + element.y
      ];
    } else if (isLinearElement(element)) {
      bounds = getLinearElementRotatedBounds(element, cx, cy, elementsMap);
    } else if (element.type === "diamond") {
      const [x11, y11] = pointRotateRads(
        pointFrom(cx, y1),
        pointFrom(cx, cy),
        element.angle
      );
      const [x12, y12] = pointRotateRads(
        pointFrom(cx, y2),
        pointFrom(cx, cy),
        element.angle
      );
      const [x22, y22] = pointRotateRads(
        pointFrom(x1, cy),
        pointFrom(cx, cy),
        element.angle
      );
      const [x21, y21] = pointRotateRads(
        pointFrom(x2, cy),
        pointFrom(cx, cy),
        element.angle
      );
      const minX = Math.min(x11, x12, x22, x21);
      const minY = Math.min(y11, y12, y22, y21);
      const maxX = Math.max(x11, x12, x22, x21);
      const maxY = Math.max(y11, y12, y22, y21);
      bounds = [minX, minY, maxX, maxY];
    } else if (element.type === "ellipse") {
      const w = (x2 - x1) / 2;
      const h = (y2 - y1) / 2;
      const cos = Math.cos(element.angle);
      const sin = Math.sin(element.angle);
      const ww = Math.hypot(w * cos, h * sin);
      const hh = Math.hypot(h * cos, w * sin);
      bounds = [cx - ww, cy - hh, cx + ww, cy + hh];
    } else {
      const [x11, y11] = pointRotateRads(
        pointFrom(x1, y1),
        pointFrom(cx, cy),
        element.angle
      );
      const [x12, y12] = pointRotateRads(
        pointFrom(x1, y2),
        pointFrom(cx, cy),
        element.angle
      );
      const [x22, y22] = pointRotateRads(
        pointFrom(x2, y2),
        pointFrom(cx, cy),
        element.angle
      );
      const [x21, y21] = pointRotateRads(
        pointFrom(x2, y1),
        pointFrom(cx, cy),
        element.angle
      );
      const minX = Math.min(x11, x12, x22, x21);
      const minY = Math.min(y11, y12, y22, y21);
      const maxX = Math.max(x11, x12, x22, x21);
      const maxY = Math.max(y11, y12, y22, y21);
      bounds = [minX, minY, maxX, maxY];
    }
    return bounds;
  }
};
var getElementAbsoluteCoords = (element, elementsMap, includeBoundText = false) => {
  if (isFreeDrawElement(element)) {
    return getFreeDrawElementAbsoluteCoords(element);
  } else if (isLinearElement(element)) {
    return LinearElementEditor.getElementAbsoluteCoords(
      element,
      elementsMap,
      includeBoundText
    );
  } else if (isTextElement(element)) {
    const container = elementsMap ? getContainerElement(element, elementsMap) : null;
    if (isArrowElement(container)) {
      const { x, y } = LinearElementEditor.getBoundTextElementPosition(
        container,
        element,
        elementsMap
      );
      return [
        x,
        y,
        x + element.width,
        y + element.height,
        x + element.width / 2,
        y + element.height / 2
      ];
    }
  }
  return [
    element.x,
    element.y,
    element.x + element.width,
    element.y + element.height,
    element.x + element.width / 2,
    element.y + element.height / 2
  ];
};
var getElementVisibleBounds = (element, elementsMap) => {
  if (!isEllipseArcElement(element)) {
    return getElementBounds(element, elementsMap);
  }
  const bounds = [Infinity, Infinity, -Infinity, -Infinity];
  for (const segment of getSegmentsOnEllipse(element)) {
    for (const [x, y] of segment) {
      bounds[0] = Math.min(bounds[0], x);
      bounds[1] = Math.min(bounds[1], y);
      bounds[2] = Math.max(bounds[2], x);
      bounds[3] = Math.max(bounds[3], y);
    }
  }
  return bounds;
};
var getSegmentsOnEllipse = (ellipse3) => {
  const center = pointFrom(
    ellipse3.x + ellipse3.width / 2,
    ellipse3.y + ellipse3.height / 2
  );
  const a2 = ellipse3.width / 2;
  const b2 = ellipse3.height / 2;
  const segments = [];
  const points = [];
  const n = 90;
  const deltaT = Math.PI * 2 / n;
  if (isEllipseArcElement(ellipse3)) {
    const { start, sweep } = ellipse3.arc;
    const steps = Math.max(1, Math.ceil(sweep / deltaT));
    points.push(center);
    for (let i = 0; i <= steps; i++) {
      const t = start + i / steps * sweep;
      const x = center[0] + a2 * Math.cos(t);
      const y = center[1] + b2 * Math.sin(t);
      points.push(pointRotateRads(pointFrom(x, y), center, ellipse3.angle));
    }
    points.push(center);
  } else {
    for (let i = 0; i < n; i++) {
      const t = i * deltaT;
      const x = center[0] + a2 * Math.cos(t);
      const y = center[1] + b2 * Math.sin(t);
      points.push(pointRotateRads(pointFrom(x, y), center, ellipse3.angle));
    }
  }
  for (let i = 0; i < points.length - 1; i++) {
    segments.push(lineSegment(points[i], points[i + 1]));
  }
  segments.push(lineSegment(points[points.length - 1], points[0]));
  return segments;
};
var getDiamondPoints = (element) => {
  const topX = Math.floor(element.width / 2) + 1;
  const topY = 0;
  const rightX = element.width;
  const rightY = Math.floor(element.height / 2) + 1;
  const bottomX = topX;
  const bottomY = element.height;
  const leftX = 0;
  const leftY = rightY;
  return [topX, topY, rightX, rightY, bottomX, bottomY, leftX, leftY];
};
var getBezierValueForT = (t, p0, p1, p2, p3) => {
  const oneMinusT = 1 - t;
  return Math.pow(oneMinusT, 3) * p0 + 3 * Math.pow(oneMinusT, 2) * t * p1 + 3 * oneMinusT * Math.pow(t, 2) * p2 + Math.pow(t, 3) * p3;
};
var solveQuadratic = (p0, p1, p2, p3) => {
  const i = p1 - p0;
  const j = p2 - p1;
  const k = p3 - p2;
  const a2 = 3 * i - 6 * j + 3 * k;
  const b2 = 6 * j - 6 * i;
  const c = 3 * i;
  const sqrtPart = b2 * b2 - 4 * a2 * c;
  const hasSolution = sqrtPart >= 0;
  if (!hasSolution) {
    return false;
  }
  let s1 = null;
  let s2 = null;
  let t1 = Infinity;
  let t2 = Infinity;
  if (a2 === 0) {
    t1 = t2 = -c / b2;
  } else {
    t1 = (-b2 + Math.sqrt(sqrtPart)) / (2 * a2);
    t2 = (-b2 - Math.sqrt(sqrtPart)) / (2 * a2);
  }
  if (t1 >= 0 && t1 <= 1) {
    s1 = getBezierValueForT(t1, p0, p1, p2, p3);
  }
  if (t2 >= 0 && t2 <= 1) {
    s2 = getBezierValueForT(t2, p0, p1, p2, p3);
  }
  return [s1, s2];
};
var getCubicBezierCurveBound = (p0, p1, p2, p3) => {
  const solX = solveQuadratic(p0[0], p1[0], p2[0], p3[0]);
  const solY = solveQuadratic(p0[1], p1[1], p2[1], p3[1]);
  let minX = Math.min(p0[0], p3[0]);
  let maxX = Math.max(p0[0], p3[0]);
  if (solX) {
    const xs = solX.filter((x) => x !== null);
    minX = Math.min(minX, ...xs);
    maxX = Math.max(maxX, ...xs);
  }
  let minY = Math.min(p0[1], p3[1]);
  let maxY = Math.max(p0[1], p3[1]);
  if (solY) {
    const ys = solY.filter((y) => y !== null);
    minY = Math.min(minY, ...ys);
    maxY = Math.max(maxY, ...ys);
  }
  return [minX, minY, maxX, maxY];
};
var getMinMaxXYFromCurvePathOps = (ops, transformXY) => {
  let currentP = pointFrom(0, 0);
  const { minX, minY, maxX, maxY } = ops.reduce(
    (limits, { op, data }) => {
      if (op === "move") {
        const p = pointFromArray(data);
        invariant(p != null, "Op data is not a point");
        currentP = p;
      } else if (op === "bcurveTo") {
        const _p1 = pointFrom(data[0], data[1]);
        const _p2 = pointFrom(data[2], data[3]);
        const _p3 = pointFrom(data[4], data[5]);
        const p1 = transformXY ? transformXY(_p1) : _p1;
        const p2 = transformXY ? transformXY(_p2) : _p2;
        const p3 = transformXY ? transformXY(_p3) : _p3;
        const p0 = transformXY ? transformXY(currentP) : currentP;
        currentP = _p3;
        const [minX2, minY2, maxX2, maxY2] = getCubicBezierCurveBound(
          p0,
          p1,
          p2,
          p3
        );
        limits.minX = Math.min(limits.minX, minX2);
        limits.minY = Math.min(limits.minY, minY2);
        limits.maxX = Math.max(limits.maxX, maxX2);
        limits.maxY = Math.max(limits.maxY, maxY2);
      } else if (op === "lineTo") {
      } else if (op === "qcurveTo") {
      }
      return limits;
    },
    { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
  );
  return [minX, minY, maxX, maxY];
};
var getBoundsFromPoints = (points, padding = 0) => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of points) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  return [minX - padding, minY - padding, maxX + padding, maxY + padding];
};
var getFreeDrawElementAbsoluteCoords = (element) => {
  const [minX, minY, maxX, maxY] = getBoundsFromPoints(element.points);
  const x1 = minX + element.x;
  const y1 = minY + element.y;
  const x2 = maxX + element.x;
  const y2 = maxY + element.y;
  return [x1, y1, x2, y2, (x1 + x2) / 2, (y1 + y2) / 2];
};
var CARDINALITY_MARKER_SIZE = 20;
var CROWFOOT_ARROWHEAD_SIZE = 15;
var CARDINALITY_ONE_OR_MANY_BAR_OFFSET = -0.25;
var CARDINALITY_INNER_BAR_OFFSET = -0.5;
var CARDINALITY_ZERO_CIRCLE_OFFSET = 1.5;
var CARDINALITY_ZERO_CIRCLE_SCALE = 0.8;
var getArrowheadSize = (arrowhead) => {
  switch (arrowhead) {
    case "arrow":
      return 25;
    case "diamond":
    case "diamond_outline":
      return 12;
    case "cardinality_many":
    case "cardinality_one_or_many":
    case "cardinality_zero_or_many":
      return CROWFOOT_ARROWHEAD_SIZE;
    case "cardinality_one":
    case "cardinality_exactly_one":
    case "cardinality_zero_or_one":
      return CARDINALITY_MARKER_SIZE;
    default:
      return 15;
  }
};
var ARROW_ARROWHEAD_ANGLE = 20;
var ARROW_ARROWHEAD_WIDEST_ANGLE = 30;
var ARROW_ARROWHEAD_WIDEST_SIZE = 10;
var getArrowheadAngle = (arrowhead, size = getArrowheadSize(arrowhead)) => {
  switch (arrowhead) {
    case "bar":
      return 90;
    case "arrow": {
      const fullSize = getArrowheadSize(arrowhead);
      const shrinkage = clamp(
        (fullSize - size) / (fullSize - ARROW_ARROWHEAD_WIDEST_SIZE),
        0,
        1
      );
      return ARROW_ARROWHEAD_ANGLE + (ARROW_ARROWHEAD_WIDEST_ANGLE - ARROW_ARROWHEAD_ANGLE) * shrinkage;
    }
    default:
      return 25;
  }
};
var getArrowheadCorner = (element, position) => {
  const { points } = element;
  const [tip, corner, prev] = position === "end" ? [points.at(-1), points.at(-2), points.at(-3)] : [points[0], points[1], points[2]];
  if (!tip || !corner || !prev) {
    return null;
  }
  let length = pointDistance(tip, corner);
  let prevLength = pointDistance(corner, prev);
  if (length === 0 || prevLength === 0) {
    return null;
  }
  if (isElbowArrow(element)) {
    const rounding = Math.min(ELBOW_ARROW_CORNER_RADIUS, length / 2, prevLength / 2) / 2;
    length -= rounding;
    prevLength -= rounding;
  }
  const turn = Math.acos(
    clamp(
      vectorDot(vectorFromPoint(tip, corner), vectorFromPoint(corner, prev)) / (length * prevLength),
      -1,
      1
    )
  );
  return { length, prevLength, turn };
};
var getSidesClearSize = ({ length, turn }, sideAngle, clearance) => {
  const angle2 = degreesToRadians(sideAngle);
  if (turn <= angle2) {
    return Infinity;
  }
  return (length * Math.sin(turn) - clearance) / Math.sin(turn - angle2);
};
var isCardinalityArrowhead = (arrowhead) => arrowhead.startsWith("cardinality_");
var getCardinalityMarkerScale = (marker, { length, turn }, strokeWidth) => {
  const bar = (offset) => {
    const angle2 = degreesToRadians(getArrowheadAngle("cardinality_one"));
    return length / (getArrowheadSize("cardinality_one") * (offset + Math.cos(angle2) + // the bar's ends stay closer to the arrow than to the previous
    // segment, which (other than when going straight) is at an angle
    Math.sin(angle2) * Math.tan(turn / 2)));
  };
  const crowsFoot = () => length / getArrowheadSize("cardinality_many");
  const circle = () => (length - (strokeWidth - 2) * CARDINALITY_ZERO_CIRCLE_SCALE / 2 - strokeWidth) / (getArrowheadSize("circle_outline") * (CARDINALITY_ZERO_CIRCLE_OFFSET + CARDINALITY_ZERO_CIRCLE_SCALE / 2));
  switch (marker) {
    case "cardinality_one":
      return Math.min(1, bar(0));
    case "cardinality_many":
      return Math.min(1, crowsFoot());
    case "cardinality_one_or_many":
      return Math.min(1, crowsFoot(), bar(CARDINALITY_ONE_OR_MANY_BAR_OFFSET));
    case "cardinality_exactly_one":
      return Math.min(1, bar(CARDINALITY_INNER_BAR_OFFSET), bar(0));
    case "cardinality_zero_or_one":
      return Math.min(1, circle(), bar(CARDINALITY_INNER_BAR_OFFSET));
    case "cardinality_zero_or_many":
      return Math.min(1, crowsFoot(), circle());
  }
};
var getArrowheadSizeBeyondLastSegment = (element, position, arrowhead) => {
  const corner = getArrowheadCorner(element, position);
  if (!corner) {
    return 0;
  }
  const { length, prevLength, turn } = corner;
  const maxSize = (length + prevLength) / 2;
  const isCurved = !!element.roundness && !isElbowArrow(element);
  const marker = position === "start" ? element.startArrowhead : element.endArrowhead;
  if (marker && isCardinalityArrowhead(marker)) {
    return isCurved ? 0 : getArrowheadSize(arrowhead) * getCardinalityMarkerScale(marker, corner, element.strokeWidth);
  }
  if (arrowhead === "circle" || arrowhead === "circle_outline") {
    return maxSize;
  }
  if (isCurved) {
    return 0;
  }
  switch (arrowhead) {
    case "bar":
      return Math.min(maxSize, length / Math.tan(turn / 2));
    case "diamond":
    case "diamond_outline":
      return length / 2;
    case "triangle":
    case "triangle_outline":
      return Math.min(
        maxSize,
        getSidesClearSize(corner, getArrowheadAngle(arrowhead), 0)
      );
    case "arrow": {
      const legibleSize = getArrowheadSize(arrowhead) / 2;
      return Math.min(
        legibleSize,
        maxSize,
        getSidesClearSize(
          corner,
          getArrowheadAngle(arrowhead, legibleSize),
          element.strokeWidth
        ),
        getSidesClearSize(
          corner,
          getArrowheadAngle(arrowhead, 0),
          element.strokeWidth
        )
      );
    }
    default:
      return 0;
  }
};
var getArrowheadPoints = (element, shape, position, arrowhead, offsetMultiplier = 0) => {
  if (arrowhead === null) {
    return null;
  }
  if (shape.length < 1) {
    return null;
  }
  const ops = getCurvePathOps(shape[0]);
  if (ops.length < 1) {
    return null;
  }
  const index = position === "start" ? 1 : ops.length - 1;
  const data = ops[index].data;
  invariant(data.length === 6, "Op data length is not 6");
  const p3 = pointFrom(data[4], data[5]);
  const p2 = pointFrom(data[2], data[3]);
  const p1 = pointFrom(data[0], data[1]);
  const prevOp = ops[index - 1];
  let p0 = pointFrom(0, 0);
  if (prevOp.op === "move") {
    const p = pointFromArray(prevOp.data);
    invariant(p != null, "Op data is not a point");
    p0 = p;
  } else if (prevOp.op === "bcurveTo") {
    p0 = pointFrom(prevOp.data[4], prevOp.data[5]);
  }
  const equation = (t, idx) => Math.pow(1 - t, 3) * p3[idx] + 3 * t * Math.pow(1 - t, 2) * p2[idx] + 3 * Math.pow(t, 2) * (1 - t) * p1[idx] + p0[idx] * Math.pow(t, 3);
  const [x2, y2] = position === "start" ? p0 : p3;
  const [x1, y1] = [equation(0.3, 0), equation(0.3, 1)];
  const distance3 = Math.hypot(x2 - x1, y2 - y1);
  const nx = (x2 - x1) / distance3;
  const ny = (y2 - y1) / distance3;
  const size = getArrowheadSize(arrowhead);
  let length = 0;
  {
    const [cx, cy] = position === "end" ? element.points[element.points.length - 1] : element.points[0];
    const [px, py] = element.points.length > 1 ? position === "end" ? element.points[element.points.length - 2] : element.points[1] : [0, 0];
    length = Math.hypot(cx - px, cy - py);
  }
  const lengthMultiplier = arrowhead === "diamond" || arrowhead === "diamond_outline" ? 0.25 : 0.5;
  let minSize = Math.min(size, length * lengthMultiplier);
  if (minSize < size) {
    minSize = Math.min(
      size,
      Math.max(
        minSize,
        getArrowheadSizeBeyondLastSegment(element, position, arrowhead)
      )
    );
  }
  const tx = x2 - nx * minSize * offsetMultiplier;
  const ty = y2 - ny * minSize * offsetMultiplier;
  const xs = tx - nx * minSize;
  const ys = ty - ny * minSize;
  if (arrowhead === "circle" || arrowhead === "circle_outline") {
    const diameter = Math.hypot(ys - ty, xs - tx) + element.strokeWidth - 2;
    return [tx, ty, diameter];
  }
  const angle2 = getArrowheadAngle(arrowhead, minSize);
  if (arrowhead === "cardinality_many" || arrowhead === "cardinality_one_or_many") {
    const [x32, y32] = pointRotateRads(
      pointFrom(tx, ty),
      pointFrom(xs, ys),
      degreesToRadians(-angle2)
    );
    const [x42, y42] = pointRotateRads(
      pointFrom(tx, ty),
      pointFrom(xs, ys),
      degreesToRadians(angle2)
    );
    return [xs, ys, x32, y32, x42, y42];
  }
  const [x3, y3] = pointRotateRads(
    pointFrom(xs, ys),
    pointFrom(tx, ty),
    -angle2 * Math.PI / 180
  );
  const [x4, y4] = pointRotateRads(
    pointFrom(xs, ys),
    pointFrom(tx, ty),
    degreesToRadians(angle2)
  );
  if (arrowhead === "diamond" || arrowhead === "diamond_outline") {
    let ox;
    let oy;
    if (position === "start") {
      const [px, py] = element.points.length > 1 ? element.points[1] : [0, 0];
      [ox, oy] = pointRotateRads(
        pointFrom(tx + minSize * 2, ty),
        pointFrom(tx, ty),
        Math.atan2(py - ty, px - tx)
      );
    } else {
      const [px, py] = element.points.length > 1 ? element.points[element.points.length - 2] : [0, 0];
      [ox, oy] = pointRotateRads(
        pointFrom(tx - minSize * 2, ty),
        pointFrom(tx, ty),
        Math.atan2(ty - py, tx - px)
      );
    }
    return [tx, ty, x3, y3, ox, oy, x4, y4];
  }
  return [tx, ty, x3, y3, x4, y4];
};
var generateLinearElementShape = (element) => {
  const generator = rough.generator();
  const options = generateRoughOptions(element);
  const method = (() => {
    if (element.roundness) {
      return "curve";
    }
    if (options.fill) {
      return "polygon";
    }
    return "linearPath";
  })();
  return generator[method](
    element.points,
    options
  );
};
var getLinearElementRotatedBounds = (element, cx, cy, elementsMap) => {
  const boundTextElement = getBoundTextElement(element, elementsMap);
  if (element.points.length < 2) {
    const [pointX, pointY] = element.points[0];
    const [x, y] = pointRotateRads(
      pointFrom(element.x + pointX, element.y + pointY),
      pointFrom(cx, cy),
      element.angle
    );
    let coords2 = [x, y, x, y];
    if (boundTextElement) {
      const coordsWithBoundText = LinearElementEditor.getMinMaxXYWithBoundText(
        element,
        elementsMap,
        [x, y, x, y],
        boundTextElement
      );
      coords2 = [
        coordsWithBoundText[0],
        coordsWithBoundText[1],
        coordsWithBoundText[2],
        coordsWithBoundText[3]
      ];
    }
    return coords2;
  }
  const cachedShape = ShapeCache.get(element, null)?.[0];
  const shape = cachedShape ?? generateLinearElementShape(element);
  const ops = getCurvePathOps(shape);
  const transformXY = ([x, y]) => pointRotateRads(
    pointFrom(element.x + x, element.y + y),
    pointFrom(cx, cy),
    element.angle
  );
  const res = getMinMaxXYFromCurvePathOps(ops, transformXY);
  let coords = [res[0], res[1], res[2], res[3]];
  if (boundTextElement) {
    const coordsWithBoundText = LinearElementEditor.getMinMaxXYWithBoundText(
      element,
      elementsMap,
      coords,
      boundTextElement
    );
    coords = [
      coordsWithBoundText[0],
      coordsWithBoundText[1],
      coordsWithBoundText[2],
      coordsWithBoundText[3]
    ];
  }
  return coords;
};
var getElementBounds = (element, elementsMap, nonRotated = false) => {
  return ElementBounds.getBounds(element, elementsMap, nonRotated);
};
var getCommonBounds = (elements, elementsMap) => {
  if (!sizeOf(elements)) {
    return [0, 0, 0, 0];
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const _elementsMap = elementsMap || arrayToMap(elements);
  elements.forEach((element) => {
    const [x1, y1, x2, y2] = getElementBounds(element, _elementsMap);
    minX = Math.min(minX, x1);
    minY = Math.min(minY, y1);
    maxX = Math.max(maxX, x2);
    maxY = Math.max(maxY, y2);
  });
  return [minX, minY, maxX, maxY];
};
var getElementPointsCoords = (element, points) => {
  const gen = rough.generator();
  const curve3 = element.roundness == null ? gen.linearPath(
    points,
    generateRoughOptions(element)
  ) : gen.curve(points, generateRoughOptions(element));
  const ops = getCurvePathOps(curve3);
  const [minX, minY, maxX, maxY] = getMinMaxXYFromCurvePathOps(ops);
  return [
    minX + element.x,
    minY + element.y,
    maxX + element.x,
    maxY + element.y
  ];
};
var aabbForElement = (element, elementsMap, offset) => {
  if (isEllipseArcElement(element)) {
    const [minX, minY, maxX, maxY] = getElementVisibleBounds(
      element,
      elementsMap
    );
    const [topOffset, rightOffset, downOffset, leftOffset] = offset ?? [
      0,
      0,
      0,
      0
    ];
    return [
      minX - leftOffset,
      minY - topOffset,
      maxX + rightOffset,
      maxY + downOffset
    ];
  }
  const bbox = {
    minX: element.x,
    minY: element.y,
    maxX: element.x + element.width,
    maxY: element.y + element.height,
    midX: element.x + element.width / 2,
    midY: element.y + element.height / 2
  };
  const center = elementCenterPoint(element, elementsMap);
  const [topLeftX, topLeftY] = pointRotateRads(
    pointFrom(bbox.minX, bbox.minY),
    center,
    element.angle
  );
  const [topRightX, topRightY] = pointRotateRads(
    pointFrom(bbox.maxX, bbox.minY),
    center,
    element.angle
  );
  const [bottomRightX, bottomRightY] = pointRotateRads(
    pointFrom(bbox.maxX, bbox.maxY),
    center,
    element.angle
  );
  const [bottomLeftX, bottomLeftY] = pointRotateRads(
    pointFrom(bbox.minX, bbox.maxY),
    center,
    element.angle
  );
  const bounds = [
    Math.min(topLeftX, topRightX, bottomRightX, bottomLeftX),
    Math.min(topLeftY, topRightY, bottomRightY, bottomLeftY),
    Math.max(topLeftX, topRightX, bottomRightX, bottomLeftX),
    Math.max(topLeftY, topRightY, bottomRightY, bottomLeftY)
  ];
  if (offset) {
    const [topOffset, rightOffset, downOffset, leftOffset] = offset;
    return [
      bounds[0] - leftOffset,
      bounds[1] - topOffset,
      bounds[2] + rightOffset,
      bounds[3] + downOffset
    ];
  }
  return bounds;
};
var pointInsideBounds = (p, bounds) => p[0] > bounds[0] && p[0] < bounds[2] && p[1] > bounds[1] && p[1] < bounds[3];
var doBoundsIntersect = (bounds1, bounds2) => {
  if (bounds1 == null || bounds2 == null) {
    return false;
  }
  const [minX1, minY1, maxX1, maxY1] = bounds1;
  const [minX2, minY2, maxX2, maxY2] = bounds2;
  return minX1 < maxX2 && maxX1 > minX2 && minY1 < maxY2 && maxY1 > minY2;
};
var elementCenterPoint = (element, elementsMap, xOffset = 0, yOffset = 0) => {
  if (isLinearElement(element) || isFreeDrawElement(element)) {
    const [x1, y1, x2, y2] = getElementAbsoluteCoords(element, elementsMap);
    const [x3, y3] = pointFrom((x1 + x2) / 2, (y1 + y2) / 2);
    return pointFrom(x3 + xOffset, y3 + yOffset);
  }
  const [x, y] = getCenterForBounds(getElementBounds(element, elementsMap));
  return pointFrom(x + xOffset, y + yOffset);
};

// packages/element/src/utils.ts
var ElementShapesCache = /* @__PURE__ */ new WeakMap();
var getElementShapesCacheEntry = (element, offset) => {
  const record = ElementShapesCache.get(element);
  if (!record) {
    return void 0;
  }
  const { version, shapes } = record;
  if (version !== element.version) {
    ElementShapesCache.delete(element);
    return void 0;
  }
  return shapes.get(offset);
};
var setElementShapesCacheEntry = (element, shape, offset) => {
  const record = ElementShapesCache.get(element);
  if (!record) {
    ElementShapesCache.set(element, {
      version: element.version,
      shapes: /* @__PURE__ */ new Map([[offset, shape]])
    });
    return;
  }
  const { version, shapes } = record;
  if (version !== element.version) {
    ElementShapesCache.set(element, {
      version: element.version,
      shapes: /* @__PURE__ */ new Map([[offset, shape]])
    });
    return;
  }
  shapes.set(offset, shape);
};
function deconstructLinearOrFreeDrawElement(element, elementsMap) {
  const cachedShape = getElementShapesCacheEntry(element, 0);
  if (cachedShape) {
    return cachedShape;
  }
  const ops = generateLinearCollisionShape(element, elementsMap);
  const lines = [];
  const curves = [];
  for (let idx = 0; idx < ops.length; idx += 1) {
    const op = ops[idx];
    const prevPoint = ops[idx - 1] && pointFromArray(ops[idx - 1].data.slice(-2));
    switch (op.op) {
      case "move":
        continue;
      case "lineTo":
        if (!prevPoint) {
          throw new Error("prevPoint is undefined");
        }
        lines.push(
          lineSegment(
            pointFrom(
              element.x + prevPoint[0],
              element.y + prevPoint[1]
            ),
            pointFrom(
              element.x + op.data[0],
              element.y + op.data[1]
            )
          )
        );
        continue;
      case "bcurveTo":
        if (!prevPoint) {
          throw new Error("prevPoint is undefined");
        }
        curves.push(
          curve(
            pointFrom(
              element.x + prevPoint[0],
              element.y + prevPoint[1]
            ),
            pointFrom(
              element.x + op.data[0],
              element.y + op.data[1]
            ),
            pointFrom(
              element.x + op.data[2],
              element.y + op.data[3]
            ),
            pointFrom(
              element.x + op.data[4],
              element.y + op.data[5]
            )
          )
        );
        continue;
      default: {
        console.error("Unknown op type", op.op);
      }
    }
  }
  const shape = [lines, curves];
  setElementShapesCacheEntry(element, shape, 0);
  return shape;
}
function getLinearElementPathSegments(element, elementsMap) {
  if (isElbowArrow(element)) {
    return element.points.slice(1).map(
      (point, index) => lineSegment(
        pointFrom(
          element.x + element.points[index][0],
          element.y + element.points[index][1]
        ),
        pointFrom(element.x + point[0], element.y + point[1])
      )
    );
  }
  const [lines, curves] = deconstructLinearOrFreeDrawElement(
    element,
    elementsMap
  );
  return curves.length > 0 ? curves : lines;
}
function deconstructRectanguloidElement(element, offset = 0) {
  const cachedShape = getElementShapesCacheEntry(element, offset);
  if (cachedShape) {
    return cachedShape;
  }
  let radius = element.type === "stickynote" ? getStickyNoteCornerRadius(element) : getCornerRadius(Math.min(element.width, element.height), element);
  if (radius === 0) {
    radius = 0.01;
  }
  const r = rectangle(
    pointFrom(element.x, element.y),
    pointFrom(element.x + element.width, element.y + element.height)
  );
  const top = lineSegment(
    pointFrom(r[0][0] + radius, r[0][1]),
    pointFrom(r[1][0] - radius, r[0][1])
  );
  const right = lineSegment(
    pointFrom(r[1][0], r[0][1] + radius),
    pointFrom(r[1][0], r[1][1] - radius)
  );
  const bottom = lineSegment(
    pointFrom(r[0][0] + radius, r[1][1]),
    pointFrom(r[1][0] - radius, r[1][1])
  );
  const left = lineSegment(
    pointFrom(r[0][0], r[1][1] - radius),
    pointFrom(r[0][0], r[0][1] + radius)
  );
  const baseCorners = [
    curve(
      left[1],
      pointFrom(
        left[1][0] + 2 / 3 * (r[0][0] - left[1][0]),
        left[1][1] + 2 / 3 * (r[0][1] - left[1][1])
      ),
      pointFrom(
        top[0][0] + 2 / 3 * (r[0][0] - top[0][0]),
        top[0][1] + 2 / 3 * (r[0][1] - top[0][1])
      ),
      top[0]
    ),
    // TOP LEFT
    curve(
      top[1],
      pointFrom(
        top[1][0] + 2 / 3 * (r[1][0] - top[1][0]),
        top[1][1] + 2 / 3 * (r[0][1] - top[1][1])
      ),
      pointFrom(
        right[0][0] + 2 / 3 * (r[1][0] - right[0][0]),
        right[0][1] + 2 / 3 * (r[0][1] - right[0][1])
      ),
      right[0]
    ),
    // TOP RIGHT
    curve(
      right[1],
      pointFrom(
        right[1][0] + 2 / 3 * (r[1][0] - right[1][0]),
        right[1][1] + 2 / 3 * (r[1][1] - right[1][1])
      ),
      pointFrom(
        bottom[1][0] + 2 / 3 * (r[1][0] - bottom[1][0]),
        bottom[1][1] + 2 / 3 * (r[1][1] - bottom[1][1])
      ),
      bottom[1]
    ),
    // BOTTOM RIGHT
    curve(
      bottom[0],
      pointFrom(
        bottom[0][0] + 2 / 3 * (r[0][0] - bottom[0][0]),
        bottom[0][1] + 2 / 3 * (r[1][1] - bottom[0][1])
      ),
      pointFrom(
        left[0][0] + 2 / 3 * (r[0][0] - left[0][0]),
        left[0][1] + 2 / 3 * (r[1][1] - left[0][1])
      ),
      left[0]
    )
    // BOTTOM LEFT
  ];
  const corners = offset > 0 ? baseCorners.map(
    (corner) => curveCatmullRomCubicApproxPoints(
      curveOffsetPoints(corner, offset)
    )
  ) : [
    [baseCorners[0]],
    [baseCorners[1]],
    [baseCorners[2]],
    [baseCorners[3]]
  ];
  const sides = [
    lineSegment(
      corners[0][corners[0].length - 1][3],
      corners[1][0][0]
    ),
    lineSegment(
      corners[1][corners[1].length - 1][3],
      corners[2][0][0]
    ),
    lineSegment(
      corners[2][corners[2].length - 1][3],
      corners[3][0][0]
    ),
    lineSegment(
      corners[3][corners[3].length - 1][3],
      corners[0][0][0]
    )
  ];
  const shape = [sides, corners.flat()];
  setElementShapesCacheEntry(element, shape, offset);
  return shape;
}
function getDiamondBaseCorners(element, offset = 0) {
  const [topX, topY, rightX, rightY, bottomX, bottomY, leftX, leftY] = getDiamondPoints(element);
  const verticalRadius = element.roundness ? getCornerRadius(Math.abs(topX - leftX), element) : (topX - leftX) * 0.01;
  const horizontalRadius = element.roundness ? getCornerRadius(Math.abs(rightY - topY), element) : (rightY - topY) * 0.01;
  const [top, right, bottom, left] = [
    pointFrom(element.x + topX, element.y + topY),
    pointFrom(element.x + rightX, element.y + rightY),
    pointFrom(element.x + bottomX, element.y + bottomY),
    pointFrom(element.x + leftX, element.y + leftY)
  ];
  return [
    curve(
      pointFrom(
        right[0] - verticalRadius,
        right[1] - horizontalRadius
      ),
      right,
      right,
      pointFrom(
        right[0] - verticalRadius,
        right[1] + horizontalRadius
      )
    ),
    // RIGHT
    curve(
      pointFrom(
        bottom[0] + verticalRadius,
        bottom[1] - horizontalRadius
      ),
      bottom,
      bottom,
      pointFrom(
        bottom[0] - verticalRadius,
        bottom[1] - horizontalRadius
      )
    ),
    // BOTTOM
    curve(
      pointFrom(
        left[0] + verticalRadius,
        left[1] + horizontalRadius
      ),
      left,
      left,
      pointFrom(
        left[0] + verticalRadius,
        left[1] - horizontalRadius
      )
    ),
    // LEFT
    curve(
      pointFrom(
        top[0] - verticalRadius,
        top[1] + horizontalRadius
      ),
      top,
      top,
      pointFrom(
        top[0] + verticalRadius,
        top[1] + horizontalRadius
      )
    )
    // TOP
  ];
}
function deconstructEllipseArcElement(element, offset = 0) {
  const cachedShape = getElementShapesCacheEntry(element, offset);
  if (cachedShape) {
    return cachedShape;
  }
  const cx = element.x + element.width / 2;
  const cy = element.y + element.height / 2;
  const rx = element.width / 2;
  const ry = element.height / 2;
  const { start, sweep } = element.arc;
  const end = start + sweep;
  const pointAt = (angle2, extraRadius = 0) => pointFrom(
    cx + (rx + extraRadius) * Math.cos(angle2),
    cy + (ry + extraRadius) * Math.sin(angle2)
  );
  const pieces = Math.max(1, Math.ceil(sweep / (Math.PI / 4)));
  const step = sweep / pieces;
  const handle = 4 / 3 * Math.tan(step / 4);
  const curves = [];
  for (let i = 0; i < pieces; i++) {
    const from = start + i * step;
    const to = from + step;
    const [fromX, fromY] = pointAt(from, offset);
    const [toX, toY] = pointAt(to, offset);
    curves.push(
      curve(
        pointFrom(fromX, fromY),
        pointFrom(
          fromX - handle * (rx + offset) * Math.sin(from),
          fromY + handle * (ry + offset) * Math.cos(from)
        ),
        pointFrom(
          toX + handle * (rx + offset) * Math.sin(to),
          toY - handle * (ry + offset) * Math.cos(to)
        ),
        pointFrom(toX, toY)
      )
    );
  }
  const center = pointFrom(cx, cy);
  let lines;
  if (offset === 0) {
    lines = [
      lineSegment(center, pointAt(start)),
      lineSegment(pointAt(end), center)
    ];
  } else {
    const sideways = (angle2, awayFromArc) => {
      const [x, y] = pointAt(angle2);
      const length = Math.hypot(x - cx, y - cy) || 1;
      const across = [-(y - cy) / length, (x - cx) / length];
      const along = [-rx * Math.sin(angle2), ry * Math.cos(angle2)];
      const sign = Math.sign(across[0] * along[0] + across[1] * along[1]) * awayFromArc;
      return [across[0] * sign * offset, across[1] * sign * offset];
    };
    const moved = (point, by) => pointFrom(point[0] + by[0], point[1] + by[1]);
    const startShift = sideways(start, -1);
    const endShift = sideways(end, 1);
    const startEdgeEnd = moved(pointAt(start), startShift);
    const endEdgeStart = moved(pointAt(end), endShift);
    const startCenter = moved(center, startShift);
    const endCenter = moved(center, endShift);
    lines = [
      lineSegment(startCenter, startEdgeEnd),
      lineSegment(startEdgeEnd, pointAt(start, offset)),
      lineSegment(pointAt(end, offset), endEdgeStart),
      lineSegment(endEdgeStart, endCenter),
      lineSegment(endCenter, startCenter)
    ];
  }
  const shape = [lines, curves];
  setElementShapesCacheEntry(element, shape, offset);
  return shape;
}
function deconstructDiamondElement(element, offset = 0) {
  const cachedShape = getElementShapesCacheEntry(element, offset);
  if (cachedShape) {
    return cachedShape;
  }
  const baseCorners = getDiamondBaseCorners(element, offset);
  const corners = offset > 0 ? baseCorners.map(
    (corner) => curveCatmullRomCubicApproxPoints(
      curveOffsetPoints(corner, offset)
    )
  ) : [
    [baseCorners[0]],
    [baseCorners[1]],
    [baseCorners[2]],
    [baseCorners[3]]
  ];
  const sides = [
    lineSegment(
      corners[0][corners[0].length - 1][3],
      corners[1][0][0]
    ),
    lineSegment(
      corners[1][corners[1].length - 1][3],
      corners[2][0][0]
    ),
    lineSegment(
      corners[2][corners[2].length - 1][3],
      corners[3][0][0]
    ),
    lineSegment(
      corners[3][corners[3].length - 1][3],
      corners[0][0][0]
    )
  ];
  const shape = [sides, corners.flat()];
  setElementShapesCacheEntry(element, shape, offset);
  return shape;
}
var isPathALoop = (points, zoomValue = 1) => {
  if (points.length >= 3) {
    const [first, last] = [points[0], points[points.length - 1]];
    const distance3 = pointDistance(first, last);
    return distance3 <= LINE_CONFIRM_THRESHOLD / zoomValue;
  }
  return false;
};
var getCornerRadius = (x, element) => {
  if (element.roundness?.type === ROUNDNESS.PROPORTIONAL_RADIUS || element.roundness?.type === ROUNDNESS.LEGACY) {
    return x * DEFAULT_PROPORTIONAL_RADIUS;
  }
  if (element.roundness?.type === ROUNDNESS.ADAPTIVE_RADIUS) {
    const fixedRadiusSize = element.roundness?.value ?? DEFAULT_ADAPTIVE_RADIUS;
    const CUTOFF_SIZE = fixedRadiusSize / DEFAULT_PROPORTIONAL_RADIUS;
    if (x <= CUTOFF_SIZE) {
      return x * DEFAULT_PROPORTIONAL_RADIUS;
    }
    return fixedRadiusSize;
  }
  return 0;
};
var getDiagonalsForBindableElement = (element, elementsMap) => {
  const OFFSET_PX = element.type === "rectangle" ? 15 : 0;
  const shrinkSegment = (seg) => {
    const v = vectorNormalize(vectorFromPoint(seg[1], seg[0]));
    const offset = vectorScale(v, OFFSET_PX);
    return lineSegment(
      pointTranslate(seg[0], offset),
      pointTranslate(seg[1], vectorScale(offset, -1))
    );
  };
  const center = elementCenterPoint(element, elementsMap);
  const diagonalOne = shrinkSegment(
    isRectangularElement(element) ? lineSegment(
      pointRotateRads(
        pointFrom(element.x, element.y),
        center,
        element.angle
      ),
      pointRotateRads(
        pointFrom(
          element.x + element.width,
          element.y + element.height
        ),
        center,
        element.angle
      )
    ) : lineSegment(
      pointRotateRads(
        pointFrom(element.x + element.width / 2, element.y),
        center,
        element.angle
      ),
      pointRotateRads(
        pointFrom(
          element.x + element.width / 2,
          element.y + element.height
        ),
        center,
        element.angle
      )
    )
  );
  const diagonalTwo = shrinkSegment(
    isRectangularElement(element) ? lineSegment(
      pointRotateRads(
        pointFrom(element.x + element.width, element.y),
        center,
        element.angle
      ),
      pointRotateRads(
        pointFrom(element.x, element.y + element.height),
        center,
        element.angle
      )
    ) : lineSegment(
      pointRotateRads(
        pointFrom(element.x, element.y + element.height / 2),
        center,
        element.angle
      ),
      pointRotateRads(
        pointFrom(
          element.x + element.width,
          element.y + element.height / 2
        ),
        center,
        element.angle
      )
    )
  );
  return [diagonalOne, diagonalTwo];
};
var getSnappedMidpointForElbowArrow = (element, point, elementsMap, center, horizontalThreshold, verticalThreshold) => {
  const { x, y, width, height, angle: angle2 } = element;
  const nonRotated = pointRotateRads(point, center, -angle2);
  const bindingGap = getBindingGap(element);
  if (pointDistance(center, nonRotated) < bindingGap) {
    return void 0;
  }
  const [right, bottom, left, top] = getAllMidpoints(element, elementsMap);
  if (nonRotated[0] <= x + width / 2 && nonRotated[1] > center[1] - verticalThreshold && nonRotated[1] < center[1] + verticalThreshold) {
    return { point: left, onAxis: true };
  } else if (nonRotated[1] <= y + height / 2 && nonRotated[0] > center[0] - horizontalThreshold && nonRotated[0] < center[0] + horizontalThreshold) {
    return { point: top, onAxis: true };
  } else if (nonRotated[0] >= x + width / 2 && nonRotated[1] > center[1] - verticalThreshold && nonRotated[1] < center[1] + verticalThreshold) {
    return { point: right, onAxis: true };
  } else if (nonRotated[1] >= y + height / 2 && nonRotated[0] > center[0] - horizontalThreshold && nonRotated[0] < center[0] + horizontalThreshold) {
    return { point: bottom, onAxis: true };
  } else if (element.type === "diamond") {
    const threshold = Math.max(horizontalThreshold, verticalThreshold);
    const edgeMidpoints = [
      // top-left, top-right, bottom-left, bottom-right
      [x + width / 4, y + height / 4, -1, -1],
      [x + 3 * width / 4, y + height / 4, 1, -1],
      [x + width / 4, y + 3 * height / 4, -1, 1],
      [x + 3 * width / 4, y + 3 * height / 4, 1, 1]
    ];
    for (const [edgeX, edgeY, dirX, dirY] of edgeMidpoints) {
      const zoneCenter = pointFrom(
        edgeX + dirX * bindingGap,
        edgeY + dirY * bindingGap
      );
      if (pointDistance(zoneCenter, nonRotated) < threshold) {
        return {
          point: pointRotateRads(
            pointFrom(edgeX, edgeY),
            center,
            angle2
          ),
          onAxis: false
        };
      }
    }
  }
  return void 0;
};
var getSnappedMidpointIndexForSimpleArrow = (element, point, elementsMap, threshold) => {
  const baseMidpoints = getAllMidpoints(element, elementsMap);
  for (let i = 0; i < baseMidpoints.length; i++) {
    if (pointDistance(baseMidpoints[i], point) <= threshold && !hitElementItself({
      point,
      element,
      threshold: 0,
      elementsMap,
      overrideShouldTestInside: true
    })) {
      return i;
    }
  }
  return -1;
};
var getAllMidpoints = (element, elementsMap) => {
  if (isEllipseArcElement(element)) {
    return [];
  }
  const center = elementCenterPoint(element, elementsMap);
  if (element.type === "diamond") {
    return getDiamondBaseCorners(element).map(
      (curve3) => pointRotateRads(bezierEquation(curve3, 0.5), center, element.angle)
    );
  }
  return [
    pointFrom(element.width, element.height / 2),
    pointFrom(element.width / 2, element.height),
    pointFrom(0, element.height / 2),
    pointFrom(element.width / 2, 0)
  ].map(
    ([x, y]) => pointRotateRads(
      pointFrom(element.x + x, element.y + y),
      center,
      element.angle
    )
  );
};
var getElbowArrowSnapMidPoint = (point, element, elementsMap, zoom) => {
  if (isEllipseArcElement(element)) {
    return void 0;
  }
  const TOLERANCE2 = 0.05;
  const maxDistance = maxBindingDistance_simple(zoom) + element.strokeWidth / 2;
  return getSnappedMidpointForElbowArrow(
    element,
    point,
    elementsMap,
    elementCenterPoint(element, elementsMap),
    clamp(TOLERANCE2 * element.width, 5, maxDistance),
    clamp(TOLERANCE2 * element.height, 5, maxDistance)
  );
};
var getSnapOutlineMidPoint = (point, element, elementsMap, zoom, arrow) => {
  if (arrow.elbowed) {
    return getElbowArrowSnapMidPoint(point, element, elementsMap, zoom)?.point;
  }
  const maxDistance = maxBindingDistance_simple(zoom) + element.strokeWidth / 2;
  const idx = getSnappedMidpointIndexForSimpleArrow(
    element,
    point,
    elementsMap,
    maxDistance
  );
  return idx === -1 ? void 0 : getAllMidpoints(element, elementsMap)[idx];
};
var projectFixedPointOntoDiagonal = (arrow, point, element, startOrEnd, elementsMap, zoom, isMidpointSnappingEnabled = true) => {
  invariant(arrow.points.length >= 2, "Arrow must have at least two points");
  if (isMidpointSnappingEnabled) {
    const sideMidPoint = getSnapOutlineMidPoint(
      point,
      element,
      elementsMap,
      zoom,
      arrow
    );
    if (sideMidPoint) {
      return sideMidPoint;
    }
  }
  if (arrow.width < 3 && arrow.height < 3) {
    return null;
  }
  const [diagonalOne, diagonalTwo] = getDiagonalsForBindableElement(
    element,
    elementsMap
  );
  let a2 = LinearElementEditor.getPointAtIndexGlobalCoordinates(
    arrow,
    startOrEnd === "start" ? 1 : arrow.points.length - 2,
    elementsMap
  );
  if (arrow.points.length === 2) {
    const otherBinding = startOrEnd === "start" ? arrow.endBinding : arrow.startBinding;
    const otherBindable = otherBinding && elementsMap.get(otherBinding.elementId);
    const otherFocusPoint = otherBinding && otherBindable && getGlobalFixedPointForBindableElement(
      normalizeFixedPoint(otherBinding.fixedPoint),
      otherBindable,
      elementsMap
    );
    if (otherFocusPoint) {
      a2 = otherFocusPoint;
    }
  }
  if (isEllipseArcElement(element)) {
    const through = intersectElementWithLineSegment(
      element,
      elementsMap,
      lineSegment(
        a2,
        pointFromVector(
          vectorScale(
            vectorNormalize(vectorFromPoint(point, a2)),
            pointDistance(a2, point) + Math.max(element.width, element.height) * 2
          ),
          a2
        )
      )
    ).sort((p, q) => pointDistanceSq(p, a2) - pointDistanceSq(q, a2));
    for (let index = 0; index < through.length - 1; index++) {
      const middle = pointFrom(
        (through[index][0] + through[index + 1][0]) / 2,
        (through[index][1] + through[index + 1][1]) / 2
      );
      if (pointDistance(through[index], through[index + 1]) > 1 && isPointInElement(middle, element, elementsMap)) {
        return middle;
      }
    }
    return null;
  }
  const b2 = pointFromVector(
    vectorScale(
      vectorFromPoint(point, a2),
      2 * pointDistance(a2, point) + Math.max(
        pointDistance(diagonalOne[0], diagonalOne[1]),
        pointDistance(diagonalTwo[0], diagonalTwo[1])
      )
    ),
    a2
  );
  const intersector = lineSegment(b2, a2);
  const p1 = lineSegmentIntersectionPoints(diagonalOne, intersector);
  const p2 = lineSegmentIntersectionPoints(diagonalTwo, intersector);
  const d1 = p1 && pointDistance(a2, p1);
  const d2 = p2 && pointDistance(a2, p2);
  let projection = null;
  if (d1 != null && d2 != null) {
    projection = d1 < d2 ? p1 : p2;
  } else {
    projection = p1 || p2 || null;
  }
  if (projection && isPointInElement(projection, element, elementsMap)) {
    return projection;
  }
  return null;
};

// packages/element/src/collision.ts
var shouldTestInside = (element) => {
  if (element.type === "arrow") {
    return false;
  }
  const isDraggableFromInside = hasBackground(element.type) && !isTransparent(element.backgroundColor) || hasBoundTextElement(element) || isIframeLikeElement(element) || isTextElement(element);
  if (element.type === "line") {
    return isDraggableFromInside && isPathALoop(element.points);
  }
  if (element.type === "freedraw") {
    return isDraggableFromInside && isPathALoop(element.points);
  }
  return isDraggableFromInside || isImageElement(element);
};
var cachedPoint = null;
var cachedElement = null;
var cachedArc;
var cachedThreshold = Infinity;
var cachedHit = false;
var cachedOverrideShouldTestInside = false;
var cachedFrameNameBound = null;
var frameNameBoundsEqual = (a2, b2) => a2 === b2 || !!a2 && !!b2 && a2.x === b2.x && a2.y === b2.y && a2.width === b2.width && a2.height === b2.height;
var hitElementItself = ({
  point,
  element,
  threshold,
  elementsMap,
  frameNameBound = null,
  overrideShouldTestInside = false
}) => {
  if (!isBoundToContainer(element) && cachedPoint && pointsEqual(point, cachedPoint) && (cachedHit ? cachedThreshold <= threshold : cachedThreshold >= threshold) && overrideShouldTestInside === cachedOverrideShouldTestInside && frameNameBoundsEqual(frameNameBound, cachedFrameNameBound)) {
    const derefElement = cachedElement?.deref();
    if (derefElement && derefElement.id === element.id && derefElement.version === element.version && derefElement.versionNonce === element.versionNonce && cachedArc === (element.type === "ellipse" ? element.arc : void 0)) {
      return cachedHit;
    }
  }
  const hitFrameName = frameNameBound ? isPointWithinBounds(
    pointFrom(frameNameBound.x - threshold, frameNameBound.y - threshold),
    point,
    pointFrom(
      frameNameBound.x + frameNameBound.width + threshold,
      frameNameBound.y + frameNameBound.height + threshold
    )
  ) : false;
  const bounds = getElementBounds(element, elementsMap, true);
  const hitBounds = isPointInRotatedBounds(
    point,
    bounds,
    element.angle,
    // Freedraw bounds follow the centerline points, but the ink extends past them
    isFreeDrawElement(element) ? threshold + getFreedrawMaxStrokeRadius(element) : threshold
  );
  if (!hitBounds && !hitFrameName) {
    return false;
  }
  const hitElement = (overrideShouldTestInside ? true : shouldTestInside(element)) ? (
    // Since `inShape` tests STRICTLY againt the insides of a shape
    // we would need `onShape` as well to include the "borders"
    isPointInElement(point, element, elementsMap) || isPointOnElementOutline(point, element, elementsMap, threshold)
  ) : isPointOnElementOutline(point, element, elementsMap, threshold);
  const result = hitElement || hitFrameName;
  if (!isBoundToContainer(element)) {
    cachedPoint = point;
    cachedElement = new WeakRef(element);
    cachedArc = element.type === "ellipse" ? element.arc : void 0;
    cachedThreshold = threshold;
    cachedOverrideShouldTestInside = overrideShouldTestInside;
    cachedFrameNameBound = frameNameBound;
    cachedHit = result;
  }
  return result;
};
var isPointInRotatedBounds = (point, bounds, angle2, tolerance = 0) => {
  const adjustedPoint = angle2 === 0 ? point : pointRotateRads(point, getCenterForBounds(bounds), -angle2);
  return isPointWithinBounds(
    pointFrom(bounds[0] - tolerance, bounds[1] - tolerance),
    adjustedPoint,
    pointFrom(bounds[2] + tolerance, bounds[3] + tolerance)
  );
};
var isPointClippedByEnclosingFrame = (element, point, elementsMap) => {
  if (!element.frameId) {
    return false;
  }
  const enclosingFrame = elementsMap.get(element.frameId);
  return !!enclosingFrame && isFrameLikeElement(enclosingFrame) && !pointInsideBounds(point, getElementBounds(enclosingFrame, elementsMap));
};
var bindableElementBorderDistanceIfClose = (element, point, elementsMap, tolerance = 0) => {
  const [x, y] = point;
  const t = Math.max(1, tolerance);
  const bounds = [x - t, y - t, x + t, y + t];
  const elementBounds = getElementBounds(element, elementsMap);
  if (!doBoundsIntersect(bounds, elementBounds)) {
    return -Infinity;
  }
  const isInside = isPointInElement(point, element, elementsMap);
  if (isInside && isFrameLikeElement(element)) {
    return -Infinity;
  }
  const distance3 = distanceToElement(element, elementsMap, point);
  if (isInside) {
    return distance3;
  }
  return distance3 > tolerance ? -Infinity : -distance3;
};
var isPointInBindingArea = (point, element, elementsMap, zoom) => {
  const maxDistance = maxBindingDistance_simple(zoom);
  return bindableElementBorderDistanceIfClose(
    element,
    point,
    elementsMap,
    maxDistance
  ) > -maxDistance;
};
var isOpaqueForBinding = (element) => isImageElement(element) || hasBackground(element.type) && !isTransparent(element.backgroundColor);
var getBindingCandidates = (point, elements, elementsMap, zoom) => {
  const maxDistance = maxBindingDistance_simple(zoom);
  const candidates = [];
  let occludingFrameId = null;
  for (let index = elements.length - 1; index >= 0; --index) {
    const element = elements[index];
    invariant(
      !element.isDeleted,
      "Elements passed to binding hit tests should not contain deleted elements"
    );
    if (occludingFrameId && element.frameId !== occludingFrameId) {
      continue;
    }
    if (!isBindableElement(element)) {
      continue;
    }
    if (isFrameLikeElement(element)) {
      if (isOpaqueForBinding(element) && isPointInElement(point, element, elementsMap)) {
        occludingFrameId = element.id;
      }
    }
    if (isPointClippedByEnclosingFrame(element, point, elementsMap)) {
      continue;
    }
    const distance3 = bindableElementBorderDistanceIfClose(
      element,
      point,
      elementsMap,
      maxDistance
    );
    if (distance3 > -maxDistance) {
      if (!element.locked) {
        candidates.push({ element, distance: distance3 });
      }
      if (distance3 >= 0 && isOpaqueForBinding(element)) {
        break;
      }
    }
  }
  return candidates;
};
var isPointInsideBindable = (point, element, elementsMap) => !isPointClippedByEnclosingFrame(element, point, elementsMap) && isPointInElement(point, element, elementsMap);
var getEnclosingBindableElements = (point, elements, elementsMap) => {
  const enclosing = [];
  let occludingFrameId = null;
  for (let index = elements.length - 1; index >= 0; --index) {
    const element = elements[index];
    if (occludingFrameId && element.frameId !== occludingFrameId) {
      continue;
    }
    if (!isBindableElement(element)) {
      continue;
    }
    if (isFrameLikeElement(element)) {
      if (isOpaqueForBinding(element) && isPointInElement(point, element, elementsMap)) {
        occludingFrameId = element.id;
      }
      continue;
    }
    if (!element.locked && isPointInsideBindable(point, element, elementsMap)) {
      enclosing.push(element);
    }
  }
  return enclosing;
};
var getElbowDragEnclosingIds = (point, draggedBinding, elements, elementsMap, zoom) => {
  const candidates = getEnclosingBindableElements(point, elements, elementsMap);
  if (candidates.length === 0) {
    return null;
  }
  const startElement = draggedBinding ? elementsMap.get(draggedBinding.elementId) : getHoveredElementForBinding(point, elements, elementsMap, zoom);
  if (!startElement || !isBindableElement(startElement)) {
    return null;
  }
  const enclosing = candidates.filter(
    (element) => element.id === startElement.id ? draggedBinding?.mode !== "orbit" : isBindableElementInsideOtherBindable(
      startElement,
      element,
      elementsMap
    )
  );
  return enclosing.length > 0 ? enclosing.map((element) => element.id) : null;
};
var getAllHoveredElementAtPoint = (point, elements, elementsMap, zoom) => getBindingCandidates(point, elements, elementsMap, zoom).map(
  ({ element }) => element
);
var getHoveredElementForBinding = (point, elements, elementsMap, zoom) => {
  const candidates = getBindingCandidates(point, elements, elementsMap, zoom);
  if (candidates.length === 0) {
    return null;
  }
  if (candidates.length === 1) {
    return candidates[0].element;
  }
  const closestElements = candidates.sort(
    (a2, b2) => Math.abs(a2.distance) - Math.abs(b2.distance)
  );
  const candidate = closestElements[0];
  const [cx1, cy1, cx2, cy2] = getElementBounds(candidate.element, elementsMap);
  const candidateArea = Math.max(
    1e-5,
    Math.abs(cx2 - cx1) * Math.abs(cy2 - cy1)
  );
  const overlaps = closestElements.filter((c) => c.element !== candidate.element && c.distance >= 0).map((c) => {
    const [x1, y1, x2, y2] = getElementBounds(c.element, elementsMap);
    const overlapWidth = Math.max(0, Math.min(x2, cx2) - Math.max(x1, cx1));
    const overlapHeight = Math.max(0, Math.min(y2, cy2) - Math.max(y1, cy1));
    const area = Math.max(1e-5, Math.abs(x2 - x1) * Math.abs(y2 - y1));
    return {
      ...c,
      overlapPercent: overlapHeight * overlapWidth / area,
      relativeArea: area / candidateArea
    };
  }).filter((c) => c.overlapPercent > 0.25 && c.relativeArea < 0.75);
  return candidate.distance >= 0 && overlaps.length > 0 ? overlaps[0].element : candidate.element;
};
var intersectElementWithLineSegment = (element, elementsMap, line3, offset = 0, onlyFirst = false) => {
  const intersectorBounds = [
    Math.min(line3[0][0] - offset, line3[1][0] - offset),
    Math.min(line3[0][1] - offset, line3[1][1] - offset),
    Math.max(line3[0][0] + offset, line3[1][0] + offset),
    Math.max(line3[0][1] + offset, line3[1][1] + offset)
  ];
  const elementBounds = getElementBounds(element, elementsMap);
  if (!doBoundsIntersect(intersectorBounds, elementBounds)) {
    return [];
  }
  switch (element.type) {
    case "text":
      return intersectRectanguloidWithLineSegment(
        getTextElementWithAccuratePosition(element, elementsMap),
        elementsMap,
        line3,
        offset,
        onlyFirst
      );
    case "rectangle":
    case "stickynote":
    case "image":
    case "iframe":
    case "embeddable":
    case "frame":
    case "selection":
    case "magicframe":
      return intersectRectanguloidWithLineSegment(
        element,
        elementsMap,
        line3,
        offset,
        onlyFirst
      );
    case "diamond":
      return intersectDiamondWithLineSegment(
        element,
        elementsMap,
        line3,
        offset,
        onlyFirst
      );
    case "ellipse":
      return isEllipseArcElement(element) ? intersectEllipseArcWithLineSegment(
        element,
        elementsMap,
        line3,
        offset,
        onlyFirst
      ) : intersectEllipseWithLineSegment(element, elementsMap, line3, offset);
    case "line":
    case "freedraw":
    case "arrow":
      return intersectLinearOrFreeDrawWithLineSegment(
        element,
        line3,
        elementsMap,
        onlyFirst
      );
  }
};
var CURVE_BOUNDS_EPSILON = 1e-6;
var curveIntersections = (curves, segment, intersections, center, angle2, onlyFirst = false) => {
  const b2 = [
    Math.min(segment[0][0], segment[1][0]) - CURVE_BOUNDS_EPSILON,
    Math.min(segment[0][1], segment[1][1]) - CURVE_BOUNDS_EPSILON,
    Math.max(segment[0][0], segment[1][0]) + CURVE_BOUNDS_EPSILON,
    Math.max(segment[0][1], segment[1][1]) + CURVE_BOUNDS_EPSILON
  ];
  for (const c of curves) {
    const b1 = getCubicBezierCurveBound(c[0], c[1], c[2], c[3]);
    if (!doBoundsIntersect(b1, b2)) {
      continue;
    }
    const hits = curveIntersectLineSegment(c, segment);
    if (hits.length > 0) {
      for (const j of hits) {
        intersections.push(pointRotateRads(j, center, angle2));
      }
      if (onlyFirst) {
        return intersections;
      }
    }
  }
  return intersections;
};
var lineIntersections = (lines, segment, intersections, center, angle2, onlyFirst = false) => {
  for (const l2 of lines) {
    const intersection = lineSegmentIntersectionPoints(l2, segment);
    if (intersection) {
      intersections.push(pointRotateRads(intersection, center, angle2));
      if (onlyFirst) {
        return intersections;
      }
    }
  }
  return intersections;
};
var intersectLinearOrFreeDrawWithLineSegment = (element, segment, elementsMap, onlyFirst = false) => {
  const [lines, curves] = deconstructLinearOrFreeDrawElement(
    element,
    elementsMap
  );
  const intersections = [];
  for (const l2 of lines) {
    const intersection = lineSegmentIntersectionPoints(l2, segment);
    if (intersection) {
      intersections.push(intersection);
      if (onlyFirst) {
        return intersections;
      }
    }
  }
  for (const c of curves) {
    const b1 = getCubicBezierCurveBound(c[0], c[1], c[2], c[3]);
    const b2 = [
      Math.min(segment[0][0], segment[1][0]),
      Math.min(segment[0][1], segment[1][1]),
      Math.max(segment[0][0], segment[1][0]),
      Math.max(segment[0][1], segment[1][1])
    ];
    if (!doBoundsIntersect(b1, b2)) {
      continue;
    }
    const hits = curveIntersectLineSegment(c, segment, {
      iterLimit: 10
    });
    if (hits.length > 0) {
      intersections.push(...hits);
      if (onlyFirst) {
        return intersections;
      }
    }
  }
  return intersections;
};
var intersectRectanguloidWithLineSegment = (element, elementsMap, segment, offset = 0, onlyFirst = false) => {
  const center = elementCenterPoint(element, elementsMap);
  const rotatedA = pointRotateRads(
    segment[0],
    center,
    -element.angle
  );
  const rotatedB = pointRotateRads(
    segment[1],
    center,
    -element.angle
  );
  const rotatedIntersector = lineSegment(rotatedA, rotatedB);
  const [sides, corners] = deconstructRectanguloidElement(element, offset);
  const intersections = [];
  lineIntersections(
    sides,
    rotatedIntersector,
    intersections,
    center,
    element.angle,
    onlyFirst
  );
  if (onlyFirst && intersections.length > 0) {
    return intersections;
  }
  curveIntersections(
    corners,
    rotatedIntersector,
    intersections,
    center,
    element.angle,
    onlyFirst
  );
  return intersections;
};
var intersectDiamondWithLineSegment = (element, elementsMap, l2, offset = 0, onlyFirst = false) => {
  const center = elementCenterPoint(element, elementsMap);
  const rotatedA = pointRotateRads(l2[0], center, -element.angle);
  const rotatedB = pointRotateRads(l2[1], center, -element.angle);
  const rotatedIntersector = lineSegment(rotatedA, rotatedB);
  const [sides, corners] = deconstructDiamondElement(element, offset);
  const intersections = [];
  lineIntersections(
    sides,
    rotatedIntersector,
    intersections,
    center,
    element.angle,
    onlyFirst
  );
  if (onlyFirst && intersections.length > 0) {
    return intersections;
  }
  curveIntersections(
    corners,
    rotatedIntersector,
    intersections,
    center,
    element.angle,
    onlyFirst
  );
  return intersections;
};
var intersectEllipseArcWithLineSegment = (element, elementsMap, l2, offset = 0, onlyFirst = false) => {
  const center = elementCenterPoint(element, elementsMap);
  const rotatedIntersector = lineSegment(
    pointRotateRads(l2[0], center, -element.angle),
    pointRotateRads(l2[1], center, -element.angle)
  );
  const [edges] = deconstructEllipseArcElement(element, offset);
  const intersections = [];
  lineIntersections(
    edges,
    rotatedIntersector,
    intersections,
    center,
    element.angle,
    onlyFirst
  );
  if (onlyFirst && intersections.length > 0) {
    return intersections;
  }
  const rx = element.width / 2 + offset;
  const ry = element.height / 2 + offset;
  for (const p of ellipseSegmentInterceptPoints(
    ellipse(center, rx, ry),
    rotatedIntersector
  )) {
    const angle2 = Math.atan2((p[1] - center[1]) / ry, (p[0] - center[0]) / rx);
    if (ellipseArcIncludesAngle(element.arc, angle2)) {
      intersections.push(pointRotateRads(p, center, element.angle));
    }
  }
  return intersections;
};
var intersectEllipseWithLineSegment = (element, elementsMap, l2, offset = 0) => {
  const center = elementCenterPoint(element, elementsMap);
  const rotatedA = pointRotateRads(l2[0], center, -element.angle);
  const rotatedB = pointRotateRads(l2[1], center, -element.angle);
  return ellipseSegmentInterceptPoints(
    ellipse(center, element.width / 2 + offset, element.height / 2 + offset),
    lineSegment(rotatedA, rotatedB)
  ).map((p) => pointRotateRads(p, center, element.angle));
};
var isPointOnElementOutline = (point, element, elementsMap, tolerance = 1) => distanceToElement(element, elementsMap, point) <= tolerance;
var isPointInElement = (point, element, elementsMap) => {
  if ((isLinearElement(element) || isFreeDrawElement(element)) && !isPathALoop(element.points)) {
    return false;
  }
  if (isEllipseArcElement(element)) {
    const center2 = elementCenterPoint(element, elementsMap);
    const [px, py] = pointRotateRads(point, center2, -element.angle);
    const x = (px - center2[0]) / (element.width / 2);
    const y = (py - center2[1]) / (element.height / 2);
    return x * x + y * y <= 1 && ellipseArcIncludesAngle(element.arc, Math.atan2(y, x), 0);
  }
  if (isFreeDrawElement(element)) {
    const [x12, y12, x22, y22] = getElementBounds(element, elementsMap, true);
    const [px, py] = pointRotateRads(
      point,
      pointFrom((x12 + x22) / 2, (y12 + y22) / 2),
      -element.angle
    );
    return polygonIncludesPoint(
      pointFrom(px - element.x, py - element.y),
      getFreedrawFillPolygon(element)
    );
  }
  const [x1, y1, x2, y2] = getElementBounds(element, elementsMap);
  if (!isPointWithinBounds(pointFrom(x1, y1), point, pointFrom(x2, y2))) {
    return false;
  }
  const center = pointFrom((x1 + x2) / 2, (y1 + y2) / 2);
  const otherPoint = pointFromVector(
    vectorScale(
      vectorNormalize(vectorFromPoint(point, center, 0.1)),
      Math.max(element.width, element.height) * 2
    ),
    center
  );
  const intersector = lineSegment(point, otherPoint);
  const intersections = intersectElementWithLineSegment(
    element,
    elementsMap,
    intersector
  ).filter((p, pos, arr) => arr.findIndex((q) => pointsEqual(q, p)) === pos);
  return intersections.length % 2 === 1;
};
var isBindableElementInsideOtherBindable = (innerElement, outerElement, elementsMap) => {
  const getCornerPoints = (element, offset2) => {
    const { x, y, width, height, angle: angle2 } = element;
    const center = elementCenterPoint(element, elementsMap);
    if (element.type === "diamond") {
      const [topX, topY, rightX, rightY, bottomX, bottomY, leftX, leftY] = getDiamondPoints(element);
      const corners2 = [
        pointFrom(x + topX, y + topY - offset2),
        // top
        pointFrom(x + rightX + offset2, y + rightY),
        // right
        pointFrom(x + bottomX, y + bottomY + offset2),
        // bottom
        pointFrom(x + leftX - offset2, y + leftY)
        // left
      ];
      return corners2.map((corner) => pointRotateRads(corner, center, angle2));
    }
    if (element.type === "ellipse") {
      const cx = x + width / 2;
      const cy = y + height / 2;
      const rx = width / 2;
      const ry = height / 2;
      const corners2 = [
        pointFrom(cx, cy - ry - offset2),
        // top
        pointFrom(cx + rx + offset2, cy),
        // right
        pointFrom(cx, cy + ry + offset2),
        // bottom
        pointFrom(cx - rx - offset2, cy)
        // left
      ];
      return corners2.map((corner) => pointRotateRads(corner, center, angle2));
    }
    const corners = [
      pointFrom(x - offset2, y - offset2),
      // top-left
      pointFrom(x + width + offset2, y - offset2),
      // top-right
      pointFrom(x + width + offset2, y + height + offset2),
      // bottom-right
      pointFrom(x - offset2, y + height + offset2)
      // bottom-left
    ];
    return corners.map((corner) => pointRotateRads(corner, center, angle2));
  };
  const offset = -1 * Math.max(innerElement.width, innerElement.height) / 20;
  const innerCorners = getCornerPoints(innerElement, offset);
  return innerCorners.every(
    (corner) => isPointInElement(corner, outerElement, elementsMap)
  );
};

// packages/element/src/binding.ts
var BASE_BINDING_GAP = 5;
var BASE_ARROW_MIN_LENGTH = 10;
var FOCUS_POINT_SIZE = 10 / 1.5;
var MIN_BINDABLE_SIZE = 1;
var getBindingGap = (bindTarget) => {
  return BASE_BINDING_GAP + bindTarget.strokeWidth / 2;
};
var maxBindingDistance_simple = (zoom) => {
  const BASE_BINDING_DISTANCE = Math.max(BASE_BINDING_GAP, 15);
  const zoomValue = zoom?.value && zoom.value < 1 ? zoom.value : 1;
  return clamp(
    // reducing zoom impact so that the diff between binding distance and
    // binding gap is kept to minimum when possible
    BASE_BINDING_DISTANCE / (zoomValue * 1.5),
    BASE_BINDING_DISTANCE,
    BASE_BINDING_DISTANCE * 2
  );
};
var isBindingEnabled = (appState) => {
  return appState.isBindingEnabled;
};
var bindingStrategyForElbowArrowEndpointDragging = (arrow, draggingPoints, elementsMap, elements, appState, opts) => {
  invariant(draggingPoints.size === 1, "Bound elbow arrows cannot be moved");
  const update = draggingPoints.entries().next().value;
  invariant(
    update,
    "There should be a position update for dragging an elbow arrow endpoint"
  );
  const [pointIdx, { point }] = update;
  const globalPoint = LinearElementEditor.getPointGlobalCoordinates(
    arrow,
    point,
    elementsMap
  );
  const hit = isBindingEnabled(appState) ? getHoveredElementForBinding(
    globalPoint,
    elements,
    elementsMap,
    appState.zoom
  ) : null;
  const enclosingIds = appState.selectedLinearElement?.initialState.elbowDragEnclosingIds;
  const bindInside = !!hit && (!!opts?.altKey || !!opts?.newArrow && !!opts?.initialBinding || !!enclosingIds?.includes(hit.id)) && isPointInElement(globalPoint, hit, elementsMap);
  const current = hit ? bindInside ? {
    element: hit,
    mode: "inside",
    focusPoint: globalPoint
  } : {
    element: hit,
    mode: "orbit",
    focusPoint: LinearElementEditor.getPointAtIndexGlobalCoordinates(
      arrow,
      pointIdx,
      elementsMap
    )
  } : {
    mode: null
  };
  let other = { mode: void 0 };
  if (opts?.newArrow && pointIdx !== 0 && arrow.startBinding?.mode === "inside" && !appState.selectedLinearElement?.initialState.arrowStartIsInside) {
    const startElement = elementsMap.get(arrow.startBinding.elementId);
    if (startElement && isBindableElement(startElement) && !isPointInsideBindable(globalPoint, startElement, elementsMap)) {
      other = {
        element: startElement,
        mode: "orbit",
        focusPoint: LinearElementEditor.getPointAtIndexGlobalCoordinates(
          arrow,
          0,
          elementsMap
        )
      };
    }
  }
  return pointIdx === 0 ? { start: current, end: other } : { start: other, end: current };
};
var bindingStrategyForNewSimpleArrowEndpointDragging = (arrow, draggingPoints, elementsMap, elements, startDragged, endDragged, startIdx, endIdx, appState, globalBindMode, shiftKey) => {
  let start = { mode: void 0 };
  let end = { mode: void 0 };
  const isMultiPoint = arrow.points.length > 2;
  const point = LinearElementEditor.getPointGlobalCoordinates(
    arrow,
    draggingPoints.get(startDragged ? startIdx : endIdx).point,
    elementsMap
  );
  const hit = getHoveredElementForBinding(
    point,
    elements,
    elementsMap,
    appState.zoom
  );
  if (startDragged) {
    if (hit) {
      start = {
        element: hit,
        mode: "inside",
        focusPoint: point
      };
    } else {
      start = { mode: null };
    }
    return { start, end };
  }
  if (endDragged) {
    const origin = appState?.selectedLinearElement?.initialState.origin;
    if (hit && arrow.startBinding?.elementId === hit.id) {
      const center = pointFrom(
        hit.x + hit.width / 2,
        hit.y + hit.height / 2
      );
      return {
        start: isMultiPoint ? { mode: void 0 } : {
          mode: "inside",
          element: hit,
          focusPoint: origin ?? center
        },
        end: isMultiPoint ? { mode: "orbit", element: hit, focusPoint: point } : { mode: "inside", element: hit, focusPoint: point }
      };
    }
    if (hit && arrow.startBinding) {
      const startBinding = arrow.startBinding;
      const allHits = getAllHoveredElementAtPoint(
        point,
        elements,
        elementsMap,
        appState.zoom
      );
      if (allHits.find((el) => el.id === startBinding.elementId)) {
        const otherElement = elementsMap.get(
          arrow.startBinding.elementId
        );
        invariant(otherElement, "Other element must be in the elements map");
        return {
          start: isMultiPoint ? { mode: void 0 } : {
            mode: otherElement.id !== hit.id ? "orbit" : "inside",
            element: otherElement,
            focusPoint: origin ?? pointFrom(arrow.x, arrow.y)
          },
          end: {
            mode: "orbit",
            element: hit,
            focusPoint: point
          }
        };
      }
    }
    if (arrow.startBinding && arrow.startBinding.elementId !== hit?.id) {
      const otherElement = elementsMap.get(
        arrow.startBinding.elementId
      );
      invariant(otherElement, "Other element must be in the elements map");
      const otherIsInsideBinding = !!appState.selectedLinearElement?.initialState.arrowStartIsInside;
      const other = {
        mode: otherIsInsideBinding ? "inside" : "orbit",
        element: otherElement,
        focusPoint: shiftKey ? elementCenterPoint(otherElement, elementsMap) : origin ?? pointFrom(arrow.x, arrow.y)
      };
      const isNested = hit && isBindableElementInsideOtherBindable(otherElement, hit, elementsMap);
      let current;
      if (hit) {
        const isInsideBinding = globalBindMode === "inside" || globalBindMode === "skip";
        current = {
          mode: isInsideBinding && !isNested ? "inside" : "orbit",
          element: hit,
          focusPoint: isInsideBinding || isNested ? point : point
        };
      } else {
        current = { mode: null };
      }
      return {
        start: isMultiPoint ? { mode: void 0 } : other,
        end: current
      };
    }
    if (!arrow.startBinding) {
      if (hit) {
        const isInsideBinding = globalBindMode === "inside" || globalBindMode === "skip";
        end = {
          mode: isInsideBinding ? "inside" : "orbit",
          element: hit,
          focusPoint: point
        };
      } else {
        end = { mode: null };
      }
      return { start, end };
    }
  }
  invariant(false, "New arrow creation should not reach here");
};
var bindingStrategyForSimpleArrowEndpointDragging_complex = (point, currentBinding, oppositeBinding, elementsMap, elements, globalBindMode, arrow, zoom, finalize) => {
  let current = { mode: void 0 };
  let other = { mode: void 0 };
  const isMultiPoint = arrow.points.length > 2;
  const hit = getHoveredElementForBinding(point, elements, elementsMap, zoom);
  const isOverlapping = oppositeBinding ? getAllHoveredElementAtPoint(point, elements, elementsMap, zoom).some(
    (el) => el.id === oppositeBinding.elementId
  ) : false;
  const oppositeElement = oppositeBinding ? elementsMap.get(
    oppositeBinding.elementId
  ) : null;
  const otherIsTransparent = isOverlapping && oppositeElement ? isTransparent(oppositeElement.backgroundColor) : false;
  const isNested = hit && oppositeElement && isBindableElementInsideOtherBindable(oppositeElement, hit, elementsMap);
  if (globalBindMode === "inside" || globalBindMode === "skip") {
    current = hit ? {
      element: !isOverlapping || !oppositeElement || otherIsTransparent ? hit : oppositeElement,
      focusPoint: point,
      mode: "inside"
    } : { mode: null };
    other = finalize && hit && hit.id === oppositeBinding?.elementId ? { mode: null } : other;
    return { current, other };
  }
  if (!hit) {
    return { current: { mode: null }, other };
  }
  if (hit.id === currentBinding?.elementId && currentBinding.mode === "inside") {
    return {
      current: { mode: "inside", focusPoint: point, element: hit },
      other
    };
  }
  if (oppositeBinding) {
    if (oppositeBinding.elementId === hit.id) {
      if (oppositeBinding.mode === "orbit") {
        current = { element: hit, mode: "orbit", focusPoint: point };
        other = { mode: finalize ? null : void 0 };
        return { current, other: isMultiPoint ? { mode: void 0 } : other };
      } else {
        current = { element: hit, mode: "inside", focusPoint: point };
        return { current, other: isMultiPoint ? { mode: void 0 } : other };
      }
    } else {
      if (isOverlapping && oppositeElement && !otherIsTransparent) {
        current = {
          element: oppositeElement,
          mode: "inside",
          focusPoint: point
        };
      } else {
        current = {
          element: hit,
          mode: "orbit",
          focusPoint: isNested ? point : point
        };
      }
      return { current, other: isMultiPoint ? { mode: void 0 } : other };
    }
  } else {
    current = {
      element: hit,
      mode: "orbit",
      focusPoint: point
    };
  }
  return { current, other: isMultiPoint ? { mode: void 0 } : other };
};
var getBindingStrategyForDraggingBindingElementEndpoints = (arrow, draggingPoints, screenPointerX, screenPointerY, elementsMap, elements, appState, opts) => {
  if (getFeatureFlag("COMPLEX_BINDINGS")) {
    return getBindingStrategyForDraggingBindingElementEndpoints_complex(
      arrow,
      draggingPoints,
      elementsMap,
      elements,
      appState,
      opts
    );
  }
  return getBindingStrategyForDraggingBindingElementEndpoints_simple(
    arrow,
    draggingPoints,
    screenPointerX,
    screenPointerY,
    elementsMap,
    elements,
    appState,
    opts
  );
};
var getBindingStrategyForDraggingBindingElementEndpoints_simple = (arrow, draggingPoints, scenePointerX, scenePointerY, elementsMap, elements, appState, opts) => {
  const startIdx = 0;
  const endIdx = arrow.points.length - 1;
  const startDragged = draggingPoints.has(startIdx);
  const endDragged = draggingPoints.has(endIdx);
  let start = { mode: void 0 };
  let end = { mode: void 0 };
  if (arrow.points.length < 2) {
    console.error(
      "Attempting to bind a linear element with less than 2 points"
    );
    return { start: { mode: void 0 }, end: { mode: void 0 } };
  }
  if (!startDragged && !endDragged) {
    return { start, end };
  }
  if (startDragged && endDragged) {
    return { start: { mode: null }, end: { mode: null } };
  }
  if (isElbowArrow(arrow)) {
    return bindingStrategyForElbowArrowEndpointDragging(
      arrow,
      draggingPoints,
      elementsMap,
      elements,
      appState,
      opts
    );
  }
  if (!isBindingEnabled(appState)) {
    start = startDragged ? { mode: null } : start;
    end = endDragged ? { mode: null } : end;
    return { start, end };
  }
  const otherBinding = startDragged ? arrow.endBinding : arrow.startBinding;
  const localPoint = draggingPoints.get(
    startDragged ? startIdx : endIdx
  )?.point;
  invariant(
    localPoint,
    `Local point must be defined for ${startDragged ? "start" : "end"} dragging`
  );
  const globalPoint = LinearElementEditor.getPointGlobalCoordinates(
    arrow,
    localPoint,
    elementsMap
  );
  const hit = getHoveredElementForBinding(
    opts?.angleLocked || appState.gridModeEnabled ? pointFrom(scenePointerX, scenePointerY) : globalPoint,
    elements,
    elementsMap,
    appState.zoom
  );
  const pointInElement = hit && (opts?.angleLocked ? isPointInElement(
    pointFrom(scenePointerX, scenePointerY),
    hit,
    elementsMap
  ) : isPointInElement(globalPoint, hit, elementsMap));
  const otherBindableElement = otherBinding ? elementsMap.get(
    otherBinding.elementId
  ) : void 0;
  const otherFocusPoint = otherBinding && otherBindableElement && getGlobalFixedPointForBindableElement(
    otherBinding.fixedPoint,
    otherBindableElement,
    elementsMap
  );
  const otherFocusPointIsInElement = otherBindableElement && otherFocusPoint && hitElementItself({
    point: otherFocusPoint,
    element: otherBindableElement,
    elementsMap,
    threshold: 0,
    overrideShouldTestInside: true
  });
  const otherEndpointInitialBinding = appState.selectedLinearElement?.initialState.arrowOtherEndpointInitialBinding;
  if (otherBinding && otherBinding.elementId === hit?.id && (!opts?.newArrow || appState.selectedLinearElement?.initialState.origin)) {
    return {
      start: {
        mode: "inside",
        element: hit,
        focusPoint: startDragged ? globalPoint : (
          // NOTE: Can only affect the start point because new arrows always drag the end point
          opts?.newArrow ? pointFromArray(
            getGridPoint(
              appState.selectedLinearElement.initialState.origin[0],
              appState.selectedLinearElement.initialState.origin[1],
              opts.gridSize
            )
          ) : otherBindableElement ? getGlobalFixedPointForBindableElement(
            otherBinding.fixedPoint,
            otherBindableElement,
            elementsMap
          ) : LinearElementEditor.getPointAtIndexGlobalCoordinates(
            arrow,
            0,
            elementsMap
          )
        )
        // startFixedPoint,
      },
      end: {
        mode: "inside",
        element: hit,
        focusPoint: endDragged ? globalPoint : otherBindableElement ? getGlobalFixedPointForBindableElement(
          otherBinding.fixedPoint,
          otherBindableElement,
          elementsMap
        ) : LinearElementEditor.getPointAtIndexGlobalCoordinates(
          arrow,
          -1,
          elementsMap
        )
        // endFixedPoint
      }
    };
  }
  if (opts?.altKey) {
    return {
      start: startDragged ? hit ? {
        mode: "inside",
        element: hit,
        focusPoint: globalPoint
      } : { mode: null } : start,
      end: endDragged ? hit ? {
        mode: "inside",
        element: hit,
        focusPoint: globalPoint
      } : { mode: null } : end
    };
  }
  const current = hit ? pointInElement ? {
    mode: "inside",
    element: hit,
    focusPoint: globalPoint
  } : {
    mode: "orbit",
    element: hit,
    focusPoint: projectFixedPointOntoDiagonal(
      arrow,
      opts?.angleLocked ? globalPoint : appState.gridModeEnabled ? snapBoundPointToGrid(
        pointFrom(scenePointerX, scenePointerY),
        hit,
        elementsMap,
        appState.gridSize,
        arrow,
        LinearElementEditor.getPointAtIndexGlobalCoordinates(
          arrow,
          startDragged ? 1 : -2,
          elementsMap
        )
      ) : globalPoint,
      hit,
      startDragged ? "start" : "end",
      elementsMap,
      appState.zoom,
      appState.isMidpointSnappingEnabled && !opts?.angleLocked && !appState.gridModeEnabled
    ) || globalPoint
  } : { mode: null };
  const otherEndpoint = LinearElementEditor.getPointAtIndexGlobalCoordinates(
    arrow,
    startDragged ? -1 : 0,
    elementsMap
  );
  const pointIsCloseToOtherElement = otherFocusPoint && otherBindableElement && hitElementItself({
    point: globalPoint,
    element: otherBindableElement,
    elementsMap,
    threshold: maxBindingDistance_simple(appState.zoom),
    overrideShouldTestInside: true
  });
  const otherPointWasInsideAtStart = otherEndpointInitialBinding?.mode === "inside";
  const otherNeverOverride = opts?.newArrow ? appState.selectedLinearElement?.initialState.arrowStartIsInside : otherBinding?.mode === "inside" && otherPointWasInsideAtStart;
  let other = { mode: void 0 };
  if (!otherNeverOverride) {
    if (otherBinding?.mode === "inside" && !otherPointWasInsideAtStart && otherBindableElement && !opts?.newArrow) {
      other = {
        mode: "orbit",
        element: otherBindableElement,
        focusPoint: otherFocusPoint || otherEndpoint
      };
    } else if (otherBindableElement && !otherFocusPointIsInElement && !pointIsCloseToOtherElement && appState.selectedLinearElement?.initialState.altFocusPoint) {
      other = {
        mode: "orbit",
        element: otherBindableElement,
        focusPoint: appState.selectedLinearElement.initialState.altFocusPoint
      };
    } else if (opts?.angleLocked && otherBindableElement) {
      other = {
        mode: "orbit",
        element: otherBindableElement,
        focusPoint: projectFixedPointOntoDiagonal(
          arrow,
          otherEndpoint,
          otherBindableElement,
          startDragged ? "end" : "start",
          elementsMap,
          appState.zoom,
          appState.isMidpointSnappingEnabled
        ) || otherEndpoint
      };
    }
  }
  return {
    start: startDragged ? current : other,
    end: endDragged ? current : other
  };
};
var getBindingStrategyForDraggingBindingElementEndpoints_complex = (arrow, draggingPoints, elementsMap, elements, appState, opts) => {
  const globalBindMode = appState.bindMode || "orbit";
  const startIdx = 0;
  const endIdx = arrow.points.length - 1;
  const startDragged = draggingPoints.has(startIdx);
  const endDragged = draggingPoints.has(endIdx);
  let start = { mode: void 0 };
  let end = { mode: void 0 };
  if (arrow.points.length < 2) {
    console.error(
      "Attempting to bind a linear element with less than 2 points"
    );
    return { start: { mode: void 0 }, end: { mode: void 0 } };
  }
  if (!startDragged && !endDragged) {
    return { start, end };
  }
  if (startDragged && endDragged) {
    return { start: { mode: null }, end: { mode: null } };
  }
  if (isElbowArrow(arrow)) {
    return bindingStrategyForElbowArrowEndpointDragging(
      arrow,
      draggingPoints,
      elementsMap,
      elements,
      appState,
      opts
    );
  }
  if (!isBindingEnabled(appState)) {
    start = startDragged ? { mode: null } : start;
    end = endDragged ? { mode: null } : end;
    return { start, end };
  }
  if (opts?.newArrow) {
    const { start: start2, end: end2 } = bindingStrategyForNewSimpleArrowEndpointDragging(
      arrow,
      draggingPoints,
      elementsMap,
      elements,
      startDragged,
      endDragged,
      startIdx,
      endIdx,
      appState,
      globalBindMode,
      opts?.shiftKey
    );
    return { start: start2, end: end2 };
  }
  if (startDragged) {
    const localPoint = draggingPoints.get(startIdx)?.point;
    invariant(localPoint, "Local point must be defined for start dragging");
    const globalPoint = LinearElementEditor.getPointGlobalCoordinates(
      arrow,
      localPoint,
      elementsMap
    );
    const { current, other } = bindingStrategyForSimpleArrowEndpointDragging_complex(
      globalPoint,
      arrow.startBinding,
      arrow.endBinding,
      elementsMap,
      elements,
      globalBindMode,
      arrow,
      appState.zoom,
      opts?.finalize
    );
    return { start: current, end: other };
  }
  if (endDragged) {
    const localPoint = draggingPoints.get(endIdx)?.point;
    invariant(localPoint, "Local point must be defined for end dragging");
    const globalPoint = LinearElementEditor.getPointGlobalCoordinates(
      arrow,
      localPoint,
      elementsMap
    );
    const { current, other } = bindingStrategyForSimpleArrowEndpointDragging_complex(
      globalPoint,
      arrow.endBinding,
      arrow.startBinding,
      elementsMap,
      elements,
      globalBindMode,
      arrow,
      appState.zoom,
      opts?.finalize
    );
    return { start: other, end: current };
  }
  return { start, end };
};
var applyBinding = (arrow, bindableElement, binding, startOrEnd, scene) => {
  const field = startOrEnd === "start" ? "startBinding" : "endBinding";
  const otherField = startOrEnd === "start" ? "endBinding" : "startBinding";
  const previousId = arrow[field]?.elementId;
  const previous = previousId && previousId !== bindableElement.id && previousId !== arrow[otherField]?.elementId ? scene.getNonDeletedElementsMap().get(previousId) : null;
  scene.mutateElement(arrow, { [field]: binding });
  if (previous && isBindableElement(previous)) {
    scene.mutateElement(previous, {
      boundElements: previous.boundElements?.filter(
        (element) => element.id !== arrow.id
      )
    });
  }
  const boundElementsMap = arrayToMap(bindableElement.boundElements || []);
  if (!boundElementsMap.has(arrow.id)) {
    scene.mutateElement(bindableElement, {
      boundElements: (bindableElement.boundElements || []).concat({
        id: arrow.id,
        type: "arrow"
      })
    });
  }
};
var bindBindingElement = (arrow, hoveredElement, mode, startOrEnd, scene, zoom, focusPoint, shouldSnapToOutline = true, isMidpointSnappingEnabled = true) => {
  const elementsMap = scene.getNonDeletedElementsMap();
  let binding;
  if (isElbowArrow(arrow) && mode !== "inside") {
    binding = {
      elementId: hoveredElement.id,
      mode: "orbit",
      ...calculateFixedPointForElbowArrowBinding(
        arrow,
        hoveredElement,
        startOrEnd,
        elementsMap,
        zoom,
        shouldSnapToOutline,
        isMidpointSnappingEnabled
      )
    };
  } else {
    binding = {
      elementId: hoveredElement.id,
      mode,
      ...calculateFixedPointForNonElbowArrowBinding(
        arrow,
        hoveredElement,
        startOrEnd,
        elementsMap,
        focusPoint
      )
    };
  }
  applyBinding(arrow, hoveredElement, binding, startOrEnd, scene);
};
var isEndBoundBeyondBindingArea = (arrow, startOrEnd, elementsMap, zoom) => {
  const binding = startOrEnd === "start" ? arrow.startBinding : arrow.endBinding;
  const bindableElement = binding && elementsMap.get(binding.elementId);
  return !!bindableElement && isBindableElement(bindableElement) && !isPointInBindingArea(
    LinearElementEditor.getPointAtIndexGlobalCoordinates(
      arrow,
      startOrEnd === "start" ? 0 : -1,
      elementsMap
    ),
    bindableElement,
    elementsMap,
    zoom
  );
};
var MIN_BOUND_END_EXTENSION = 100;
var getBoundEndExtension = (arrow, startOrEnd, elementsMap) => {
  const binding = startOrEnd === "start" ? arrow.startBinding : arrow.endBinding;
  const bindableElement = binding && elementsMap.get(binding.elementId);
  if (!bindableElement || !isBindableElement(bindableElement) || arrow.points.length < 2) {
    return null;
  }
  const end = LinearElementEditor.getPointAtIndexGlobalCoordinates(
    arrow,
    startOrEnd === "start" ? 0 : -1,
    elementsMap
  );
  const adjacent = LinearElementEditor.getPointAtIndexGlobalCoordinates(
    arrow,
    startOrEnd === "start" ? 1 : -2,
    elementsMap
  );
  const segmentLength = pointDistance(adjacent, end);
  if (segmentLength < PRECISION) {
    return null;
  }
  const extension = lineSegment(
    end,
    pointFromVector(
      vectorScale(
        vectorNormalize(vectorFromPoint(end, adjacent)),
        Math.max(segmentLength, MIN_BOUND_END_EXTENSION)
      ),
      end
    )
  );
  return intersectElementWithLineSegment(
    bindableElement,
    elementsMap,
    extension,
    getBindingGap(bindableElement)
  ).sort((a2, b2) => pointDistanceSq(a2, end) - pointDistanceSq(b2, end))[0] ?? null;
};
var unbindBindingElement = (arrow, startOrEnd, scene) => {
  const field = startOrEnd === "start" ? "startBinding" : "endBinding";
  const binding = arrow[field];
  if (binding == null) {
    return null;
  }
  const oppositeBinding = arrow[startOrEnd === "start" ? "endBinding" : "startBinding"];
  if (!oppositeBinding || oppositeBinding.elementId !== binding.elementId) {
    const boundElement = scene.getNonDeletedElementsMap().get(binding.elementId);
    scene.mutateElement(boundElement, {
      boundElements: boundElement.boundElements?.filter(
        (element) => element.id !== arrow.id
      )
    });
  }
  scene.mutateElement(arrow, { [field]: null });
  return binding.elementId;
};
var updateBoundArrow = (arrow, scene, elementsMap, renderEnvironment, boundElementMoved = true) => {
  const startBindingElement = arrow.startBinding ? elementsMap.get(arrow.startBinding.elementId) : null;
  const endBindingElement = arrow.endBinding ? (
    // PERF: If the arrow is bound to the same element on both ends.
    startBindingElement?.id === arrow.endBinding.elementId ? startBindingElement : elementsMap.get(arrow.endBinding.elementId)
  ) : null;
  LinearElementEditor.movePoints(
    arrow,
    scene,
    getBoundPointUpdates(arrow, elementsMap),
    void 0,
    {
      moveMidPointsWithElement: boundElementMoved && !!startBindingElement && startBindingElement?.id === endBindingElement?.id
    }
  );
  updateArrowLabel(arrow, scene, elementsMap, renderEnvironment);
};
var getBoundPointUpdates = (arrow, elementsMap) => new Map(
  bindableElementsVisitor(
    elementsMap,
    arrow,
    (bindableElement, bindingProp) => {
      if (bindableElement && isBindableElement(bindableElement) && (bindingProp === "startBinding" || bindingProp === "endBinding")) {
        const point = updateBoundPoint(
          arrow,
          bindingProp,
          arrow[bindingProp],
          bindableElement,
          elementsMap
        );
        if (point) {
          return [
            bindingProp === "startBinding" ? 0 : arrow.points.length - 1,
            { point }
          ];
        }
      }
      return null;
    }
  ).filter(
    (update) => update !== null
  )
);
var updateArrowLabel = (arrow, scene, elementsMap, renderEnvironment) => {
  const boundText = getBoundTextElement(arrow, elementsMap);
  if (boundText && !boundText.isDeleted) {
    handleBindTextResize(
      arrow,
      scene,
      false,
      false,
      false,
      false,
      renderEnvironment
    );
  }
};
var updateBoundElements = (changedElement, scene, options) => {
  if (!isBindableElement(changedElement)) {
    return;
  }
  const { simultaneouslyUpdated } = options ?? {};
  const simultaneouslyUpdatedElementIds = getSimultaneouslyUpdatedElementIds(
    simultaneouslyUpdated
  );
  let elementsMap = scene.getNonDeletedElementsMap();
  if (options?.changedElements) {
    elementsMap = new Map(elementsMap);
    options.changedElements.forEach((element) => {
      elementsMap.set(element.id, element);
    });
  }
  const visitor = (element) => {
    if (element && !isNonDeletedElement(element)) {
      console.error(
        "[NONDELETED][INVARIANT] updateBoundElements(): `isDeleted: true` in visitor"
      );
    }
    if (!isArrowElement(element) || !isNonDeletedElement(element)) {
      return;
    }
    if (!doesNeedUpdate(element, changedElement)) {
      return;
    }
    if (simultaneouslyUpdatedElementIds.has(element.id)) {
      return;
    }
    updateBoundArrow(element, scene, elementsMap, options?.renderEnvironment);
  };
  boundElementsVisitor(elementsMap, changedElement, visitor);
};
var doesNeedUpdate = (boundElement, changedElement) => {
  return boundElement.startBinding?.elementId === changedElement.id || boundElement.endBinding?.elementId === changedElement.id;
};
var simultaneouslyUpdatedElementIdsCache = /* @__PURE__ */ new WeakMap();
var getSimultaneouslyUpdatedElementIds = (simultaneouslyUpdated) => {
  if (!simultaneouslyUpdated) {
    return /* @__PURE__ */ new Set();
  }
  let ids = simultaneouslyUpdatedElementIdsCache.get(simultaneouslyUpdated);
  if (!ids) {
    ids = new Set(simultaneouslyUpdated.map((element) => element.id));
    simultaneouslyUpdatedElementIdsCache.set(simultaneouslyUpdated, ids);
  }
  return ids;
};
var getHeadingForElbowArrowSnap = (p, otherPoint, bindableElement, aabb, origPoint, elementsMap, zoom) => {
  const otherPointHeading = vectorToHeading(vectorFromPoint(otherPoint, p));
  if (!bindableElement || !aabb) {
    return otherPointHeading;
  }
  const distance3 = getDistanceForBinding(
    origPoint,
    bindableElement,
    elementsMap,
    zoom
  );
  if (!distance3) {
    return vectorToHeading(vectorFromPoint(p, getCenterForBounds(aabb)));
  }
  return headingForPointFromElement(bindableElement, aabb, p);
};
var getDistanceForBinding = (point, bindableElement, elementsMap, zoom) => {
  const distance3 = distanceToElement(bindableElement, elementsMap, point);
  const bindDistance = maxBindingDistance_simple(zoom);
  return distance3 > bindDistance ? null : distance3;
};
var snapElbowArrowPointToEllipseArcOutline = (point, element, aabb, elementsMap) => {
  const bindingGap = getBindingGap(element);
  const reach = Math.max(element.width, element.height) * 2 + bindingGap * 2;
  const center = getCenterForBounds(aabb);
  const outermostCrossing = (heading2) => intersectElementWithLineSegment(
    element,
    elementsMap,
    lineSegment(
      pointFrom(
        point[0] - heading2[0] * reach,
        point[1] - heading2[1] * reach
      ),
      pointFrom(
        point[0] + heading2[0] * reach,
        point[1] + heading2[1] * reach
      )
    ),
    bindingGap
  ).sort(
    (a2, b2) => (b2[0] - a2[0]) * heading2[0] + (b2[1] - a2[1]) * heading2[1]
  )[0];
  const heading = headingForPointFromElement(element, aabb, point);
  const otherHeading = headingIsHorizontal(heading) ? point[1] < center[1] ? HEADING_UP : HEADING_DOWN : point[0] < center[0] ? HEADING_LEFT : HEADING_RIGHT;
  return outermostCrossing(heading) ?? outermostCrossing(otherHeading) ?? null;
};
var bindPointToSnapToElementOutline = (arrowElement, bindableElement, startOrEnd, elementsMap, zoom, customIntersector, isMidpointSnappingEnabled = true) => {
  const elbowed = isElbowArrow(arrowElement);
  const point = LinearElementEditor.getPointAtIndexGlobalCoordinates(
    arrowElement,
    startOrEnd === "start" ? 0 : -1,
    elementsMap
  );
  if (arrowElement.points.length < 2) {
    return point;
  }
  const edgePoint = isRectanguloidElement(bindableElement) && elbowed ? avoidRectangularCorner(
    arrowElement,
    bindableElement,
    elementsMap,
    point
  ) : point;
  const adjacentPoint = customIntersector && !elbowed ? customIntersector[1] : LinearElementEditor.getPointAtIndexGlobalCoordinates(
    arrowElement,
    startOrEnd === "start" ? 1 : -2,
    elementsMap
  );
  const bindingGap = getBindingGap(bindableElement);
  const aabb = aabbForElement(bindableElement, elementsMap);
  const bindableCenter = getCenterForBounds(aabb);
  let intersection = null;
  if (elbowed && isEllipseArcElement(bindableElement) && !customIntersector) {
    intersection = snapElbowArrowPointToEllipseArcOutline(
      point,
      bindableElement,
      aabb,
      elementsMap
    );
  } else if (elbowed) {
    const snap = isMidpointSnappingEnabled ? getElbowArrowSnapMidPoint(edgePoint, bindableElement, elementsMap, zoom) : void 0;
    const resolved = snap?.point ?? point;
    const isHorizontal = headingIsHorizontal(
      snap?.onAxis ? vectorToHeading(vectorFromPoint(snap.point, bindableCenter)) : headingForPointFromElement(bindableElement, aabb, point)
    );
    const otherPoint = pointFrom(
      isHorizontal ? bindableCenter[0] : resolved[0],
      !isHorizontal ? bindableCenter[1] : resolved[1]
    );
    const intersector = customIntersector ?? lineSegment(
      otherPoint,
      pointFromVector(
        vectorScale(
          vectorNormalize(vectorFromPoint(resolved, otherPoint)),
          Math.max(bindableElement.width, bindableElement.height) * 2
        ),
        otherPoint
      )
    );
    const byDistanceToResolved = (a2, b2) => pointDistanceSq(a2, resolved) - pointDistanceSq(b2, resolved);
    intersection = intersectElementWithLineSegment(
      bindableElement,
      elementsMap,
      intersector,
      bindingGap
    ).sort(byDistanceToResolved)[0];
    if (!intersection) {
      const anotherPoint = pointFrom(
        !isHorizontal ? bindableCenter[0] : resolved[0],
        isHorizontal ? bindableCenter[1] : resolved[1]
      );
      const anotherIntersector = lineSegment(
        anotherPoint,
        pointFromVector(
          vectorScale(
            vectorNormalize(vectorFromPoint(resolved, anotherPoint)),
            Math.max(bindableElement.width, bindableElement.height) * 2
          ),
          anotherPoint
        )
      );
      intersection = intersectElementWithLineSegment(
        bindableElement,
        elementsMap,
        anotherIntersector,
        BASE_BINDING_GAP
      ).sort(byDistanceToResolved)[0];
    }
  } else {
    let intersector = customIntersector;
    if (!intersector) {
      const halfVector = vectorScale(
        vectorNormalize(vectorFromPoint(edgePoint, adjacentPoint)),
        pointDistance(edgePoint, adjacentPoint) + Math.max(bindableElement.width, bindableElement.height) + bindingGap * 2
      );
      intersector = customIntersector ?? lineSegment(
        pointFromVector(halfVector, adjacentPoint),
        pointFromVector(vectorScale(halfVector, -1), adjacentPoint)
      );
    }
    intersection = pointDistance(edgePoint, adjacentPoint) < 1 ? edgePoint : intersectElementWithLineSegment(
      bindableElement,
      elementsMap,
      intersector,
      bindingGap
    ).sort(
      (g, h) => pointDistanceSq(g, adjacentPoint) - pointDistanceSq(h, adjacentPoint)
    )[0];
  }
  if (!intersection || // Too close to determine vector from intersection to edgePoint
  pointDistanceSq(edgePoint, intersection) < PRECISION) {
    return edgePoint;
  }
  return intersection;
};
var avoidRectangularCorner = (arrowElement, bindTarget, elementsMap, p) => {
  const center = elementCenterPoint(bindTarget, elementsMap);
  const nonRotatedPoint = pointRotateRads(
    p,
    center,
    -bindTarget.angle
  );
  const bindingGap = getBindingGap(bindTarget);
  if (nonRotatedPoint[0] < bindTarget.x && nonRotatedPoint[1] < bindTarget.y) {
    if (nonRotatedPoint[1] - bindTarget.y > -bindingGap) {
      return pointRotateRads(
        pointFrom(bindTarget.x - bindingGap, bindTarget.y),
        center,
        bindTarget.angle
      );
    }
    return pointRotateRads(
      pointFrom(bindTarget.x, bindTarget.y - bindingGap),
      center,
      bindTarget.angle
    );
  } else if (nonRotatedPoint[0] < bindTarget.x && nonRotatedPoint[1] > bindTarget.y + bindTarget.height) {
    if (nonRotatedPoint[0] - bindTarget.x > -bindingGap) {
      return pointRotateRads(
        pointFrom(bindTarget.x, bindTarget.y + bindTarget.height + bindingGap),
        center,
        bindTarget.angle
      );
    }
    return pointRotateRads(
      pointFrom(bindTarget.x - bindingGap, bindTarget.y + bindTarget.height),
      center,
      bindTarget.angle
    );
  } else if (nonRotatedPoint[0] > bindTarget.x + bindTarget.width && nonRotatedPoint[1] > bindTarget.y + bindTarget.height) {
    if (nonRotatedPoint[0] - bindTarget.x < bindTarget.width + bindingGap) {
      return pointRotateRads(
        pointFrom(
          bindTarget.x + bindTarget.width,
          bindTarget.y + bindTarget.height + bindingGap
        ),
        center,
        bindTarget.angle
      );
    }
    return pointRotateRads(
      pointFrom(
        bindTarget.x + bindTarget.width + bindingGap,
        bindTarget.y + bindTarget.height
      ),
      center,
      bindTarget.angle
    );
  } else if (nonRotatedPoint[0] > bindTarget.x + bindTarget.width && nonRotatedPoint[1] < bindTarget.y) {
    if (nonRotatedPoint[0] - bindTarget.x < bindTarget.width + bindingGap) {
      return pointRotateRads(
        pointFrom(bindTarget.x + bindTarget.width, bindTarget.y - bindingGap),
        center,
        bindTarget.angle
      );
    }
    return pointRotateRads(
      pointFrom(bindTarget.x + bindTarget.width + bindingGap, bindTarget.y),
      center,
      bindTarget.angle
    );
  }
  return p;
};
var extractBinding = (arrow, startOrEnd, elementsMap) => {
  const binding = arrow[startOrEnd];
  if (!binding) {
    return {
      element: null,
      fixedPoint: null,
      focusPoint: null,
      binding,
      mode: null
    };
  }
  const element = elementsMap.get(
    binding.elementId
  );
  return {
    element,
    fixedPoint: binding.fixedPoint,
    focusPoint: getGlobalFixedPointForBindableElement(
      normalizeFixedPoint(binding.fixedPoint),
      element,
      elementsMap
    ),
    binding,
    mode: binding.mode
  };
};
var snapBoundPointToGrid = (outlinePoint, bindableElement, elementsMap, gridSize, arrowElement, adjacentPoint) => {
  if (!gridSize) {
    return outlinePoint;
  }
  const aabb = aabbForElement(bindableElement, elementsMap);
  const heading = adjacentPoint && (bindableElement.type === "ellipse" || bindableElement.type === "diamond") ? vectorToHeading(vectorFromPoint(adjacentPoint, outlinePoint)) : headingForPointFromElement(bindableElement, aabb, outlinePoint);
  const bindingGap = getBindingGap(bindableElement);
  const extent = Math.max(bindableElement.width, bindableElement.height) + bindingGap * 2;
  const center = getCenterForBounds(aabb);
  const absNX = Math.abs(heading[0]);
  const absNY = Math.abs(heading[1]);
  if (absNX >= absNY) {
    const [, snappedY] = getGridPoint(
      outlinePoint[0],
      outlinePoint[1],
      gridSize
    );
    const intersector2 = lineSegment(
      pointFrom(center[0] - extent, snappedY),
      pointFrom(center[0] + extent, snappedY)
    );
    const intersection2 = intersectElementWithLineSegment(
      bindableElement,
      elementsMap,
      intersector2,
      bindingGap
    ).sort(
      (a2, b2) => pointDistanceSq(a2, outlinePoint) - pointDistanceSq(b2, outlinePoint)
    )[0];
    return intersection2 ?? pointFrom(outlinePoint[0], snappedY);
  }
  const [snappedX] = getGridPoint(outlinePoint[0], outlinePoint[1], gridSize);
  const intersector = lineSegment(
    pointFrom(snappedX, center[1] - extent),
    pointFrom(snappedX, center[1] + extent)
  );
  const intersection = intersectElementWithLineSegment(
    bindableElement,
    elementsMap,
    intersector,
    bindingGap
  ).sort(
    (a2, b2) => pointDistanceSq(a2, outlinePoint) - pointDistanceSq(b2, outlinePoint)
  )[0];
  return intersection ?? pointFrom(snappedX, outlinePoint[1]);
};
var elementArea = (element) => element.width * element.height;
var updateBoundPoint = (arrow, startOrEnd, binding, bindableElement, elementsMap, dragging) => {
  if (binding == null || // We only need to update the other end if this is a 2 point line element
  binding.elementId !== bindableElement.id && arrow.points.length > 2 || // Initial arrow created on pointer down needs to not update the points
  pointsEqual(
    arrow.points[arrow.points.length - 1],
    pointFrom(0, 0)
  )) {
    return null;
  }
  const focusPoint = getGlobalFixedPointForBindableElement(
    normalizeFixedPoint(binding.fixedPoint),
    bindableElement,
    elementsMap
  );
  if (binding.mode === "inside") {
    return LinearElementEditor.createPointAt(
      arrow,
      elementsMap,
      focusPoint[0],
      focusPoint[1],
      null
    );
  }
  const { element: otherBindable, focusPoint: otherFocusPoint } = extractBinding(
    arrow,
    startOrEnd === "startBinding" ? "endBinding" : "startBinding",
    elementsMap
  );
  const otherArrowPoint = LinearElementEditor.getPointAtIndexGlobalCoordinates(
    arrow,
    startOrEnd === "startBinding" ? 1 : -2,
    elementsMap
  );
  const otherFocusPointOrArrowPoint = arrow.points.length === 2 ? otherFocusPoint || otherArrowPoint : otherArrowPoint;
  const intersector = otherFocusPointOrArrowPoint && lineSegment(focusPoint, otherFocusPointOrArrowPoint);
  const otherOutlinePoint = otherBindable && intersector && intersectElementWithLineSegment(
    otherBindable,
    elementsMap,
    intersector,
    getBindingGap(otherBindable)
  ).sort(
    (a2, b2) => pointDistanceSq(a2, focusPoint) - pointDistanceSq(b2, focusPoint)
  )[0];
  const outlinePoint = intersector && intersectElementWithLineSegment(
    bindableElement,
    elementsMap,
    intersector,
    getBindingGap(bindableElement)
  ).sort(
    (a2, b2) => pointDistanceSq(a2, otherFocusPointOrArrowPoint) - pointDistanceSq(b2, otherFocusPointOrArrowPoint)
  )[0];
  const startHasArrowhead = arrow.startArrowhead !== null;
  const endHasArrowhead = arrow.endArrowhead !== null;
  const resolvedTarget = !startHasArrowhead && !endHasArrowhead || startOrEnd === "startBinding" && startHasArrowhead || startOrEnd === "endBinding" && endHasArrowhead ? focusPoint : outlinePoint || focusPoint;
  if (otherBindable && outlinePoint && !dragging && // Arbitrary threshold to handle wireframing use cases
  elementArea(otherBindable) < elementArea(bindableElement) * 2 && hitElementItself({
    element: otherBindable,
    point: outlinePoint,
    elementsMap,
    threshold: getBindingGap(otherBindable),
    overrideShouldTestInside: true
  })) {
    return LinearElementEditor.createPointAt(
      arrow,
      elementsMap,
      resolvedTarget[0],
      resolvedTarget[1],
      null
    );
  }
  const otherTargetPoint = otherBindable ? otherOutlinePoint || otherFocusPoint || otherArrowPoint : otherArrowPoint;
  const arrowTooShort = pointDistance(otherTargetPoint, outlinePoint || focusPoint) <= BASE_ARROW_MIN_LENGTH;
  if (!otherBindable) {
    return LinearElementEditor.createPointAt(
      arrow,
      elementsMap,
      arrowTooShort ? focusPoint[0] : outlinePoint?.[0] ?? focusPoint[0],
      arrowTooShort ? focusPoint[1] : outlinePoint?.[1] ?? focusPoint[1],
      null
    );
  }
  if (arrowTooShort) {
    return LinearElementEditor.createPointAt(
      arrow,
      elementsMap,
      resolvedTarget?.[0] || focusPoint[0],
      resolvedTarget?.[1] || focusPoint[1],
      null
    );
  }
  return LinearElementEditor.createPointAt(
    arrow,
    elementsMap,
    outlinePoint?.[0] || focusPoint[0],
    outlinePoint?.[1] || focusPoint[1],
    null
  );
};
var calculateFixedPointForElbowArrowBinding = (linearElement, hoveredElement, startOrEnd, elementsMap, zoom, shouldSnapToOutline = true, isMidpointSnappingEnabled = true) => {
  const bounds = [
    hoveredElement.x,
    hoveredElement.y,
    hoveredElement.x + hoveredElement.width,
    hoveredElement.y + hoveredElement.height
  ];
  const snappedPoint = shouldSnapToOutline ? bindPointToSnapToElementOutline(
    linearElement,
    hoveredElement,
    startOrEnd,
    elementsMap,
    zoom,
    void 0,
    isMidpointSnappingEnabled
  ) : LinearElementEditor.getPointAtIndexGlobalCoordinates(
    linearElement,
    startOrEnd === "start" ? 0 : -1,
    elementsMap
  );
  const globalMidPoint = pointFrom(
    bounds[0] + (bounds[2] - bounds[0]) / 2,
    bounds[1] + (bounds[3] - bounds[1]) / 2
  );
  const nonRotatedSnappedGlobalPoint = pointRotateRads(
    snappedPoint,
    globalMidPoint,
    -hoveredElement.angle
  );
  if (hoveredElement.width < MIN_BINDABLE_SIZE || hoveredElement.height < MIN_BINDABLE_SIZE) {
    return { fixedPoint: normalizeFixedPoint([0.5, 0.5]) };
  }
  const sizeFloor = getBindingGap(hoveredElement);
  return {
    fixedPoint: normalizeFixedPoint([
      (nonRotatedSnappedGlobalPoint[0] - hoveredElement.x) / Math.max(hoveredElement.width, sizeFloor),
      (nonRotatedSnappedGlobalPoint[1] - hoveredElement.y) / Math.max(hoveredElement.height, sizeFloor)
    ])
  };
};
var calculateFixedPointForNonElbowArrowBinding = (linearElement, hoveredElement, startOrEnd, elementsMap, focusPoint) => {
  const edgePoint = focusPoint ? focusPoint : LinearElementEditor.getPointAtIndexGlobalCoordinates(
    linearElement,
    startOrEnd === "start" ? 0 : -1,
    elementsMap
  );
  const elementCenter = elementCenterPoint(hoveredElement, elementsMap);
  const nonRotatedPoint = pointRotateRads(
    edgePoint,
    elementCenter,
    -hoveredElement.angle
  );
  if (hoveredElement.width < MIN_BINDABLE_SIZE || hoveredElement.height < MIN_BINDABLE_SIZE) {
    return { fixedPoint: normalizeFixedPoint([0.5, 0.5]) };
  }
  const sizeFloor = getBindingGap(hoveredElement);
  const fixedPointX = (nonRotatedPoint[0] - hoveredElement.x) / Math.max(hoveredElement.width, sizeFloor);
  const fixedPointY = (nonRotatedPoint[1] - hoveredElement.y) / Math.max(hoveredElement.height, sizeFloor);
  return {
    fixedPoint: normalizeFixedPoint([fixedPointX, fixedPointY])
  };
};
var boundElementsVisitor = (elements, element, visit) => {
  if (isBindableElement(element)) {
    const boundElements = element.boundElements?.slice() ?? [];
    boundElements.forEach(({ id }) => {
      visit(elements.get(id), "boundElements", id);
    });
  }
};
var bindableElementsVisitor = (elements, element, visit) => {
  const result = [];
  if (element.frameId) {
    const id = element.frameId;
    result.push(visit(elements.get(id), "frameId", id));
  }
  if (isBoundToContainer(element)) {
    const id = element.containerId;
    result.push(visit(elements.get(id), "containerId", id));
  }
  if (isArrowElement(element)) {
    if (element.startBinding) {
      const id = element.startBinding.elementId;
      result.push(visit(elements.get(id), "startBinding", id));
    }
    if (element.endBinding) {
      const id = element.endBinding.elementId;
      result.push(visit(elements.get(id), "endBinding", id));
    }
  }
  return result;
};
var getGlobalFixedPointForBindableElement = (fixedPointRatio, element, elementsMap) => {
  const [fixedX, fixedY] = normalizeFixedPoint(fixedPointRatio);
  return pointRotateRads(
    pointFrom(
      element.x + element.width * fixedX,
      element.y + element.height * fixedY
    ),
    elementCenterPoint(element, elementsMap),
    element.angle
  );
};
var isFixedPoint = (fixedPoint) => {
  return Array.isArray(fixedPoint) && fixedPoint.length === 2 && fixedPoint.every((coord) => Number.isFinite(coord));
};
var FIXED_POINT_BOUND = 10;
var normalizeFixedPoint = (fixedPoint) => {
  if (!isFixedPoint(fixedPoint)) {
    return [0.5001, 0.5001];
  }
  const EPSILON2 = 1e-4;
  const clamped = fixedPoint.map(
    (ratio) => clamp(ratio, -FIXED_POINT_BOUND, FIXED_POINT_BOUND)
  );
  if (Math.abs(clamped[0] - 0.5) < EPSILON2 || Math.abs(clamped[1] - 0.5) < EPSILON2) {
    return clamped.map(
      (ratio) => Math.abs(ratio - 0.5) < EPSILON2 ? 0.5001 : ratio
    );
  }
  return clamped;
};
var bindBindingElementToFixedPoint = (arrow, bindableElement, startOrEnd, fixedPoint, scene) => {
  applyBinding(
    arrow,
    bindableElement,
    {
      elementId: bindableElement.id,
      fixedPoint: normalizeFixedPoint(fixedPoint),
      mode: "orbit"
    },
    startOrEnd,
    scene
  );
};

// packages/element/src/arrowEndpointText.ts
init_define_import_meta_env();

// packages/element/src/newElement.ts
init_define_import_meta_env();
var _newElementBase = (type, {
  x,
  y,
  strokeColor = DEFAULT_ELEMENT_PROPS.strokeColor,
  backgroundColor = DEFAULT_ELEMENT_PROPS.backgroundColor,
  fillStyle = DEFAULT_ELEMENT_PROPS.fillStyle,
  strokeWidth = DEFAULT_ELEMENT_PROPS.strokeWidth,
  strokeStyle = DEFAULT_ELEMENT_PROPS.strokeStyle,
  roughness = DEFAULT_ELEMENT_PROPS.roughness,
  opacity = DEFAULT_ELEMENT_PROPS.opacity,
  width = 0,
  height = 0,
  angle: angle2 = 0,
  groupIds = [],
  frameId = null,
  index = null,
  roundness = null,
  boundElements = null,
  link = null,
  locked = DEFAULT_ELEMENT_PROPS.locked,
  ...rest
}) => {
  if (x < -1e6 || x > 1e6 || y < -1e6 || y > 1e6 || width < -1e6 || width > 1e6 || height < -1e6 || height > 1e6) {
    console.error("New element size or position is too large", {
      x,
      y,
      width,
      height,
      // @ts-ignore
      points: rest.points
    });
  }
  const timestamp = getUpdatedTimestamp();
  const element = {
    id: rest.id || randomId(),
    type,
    x,
    y,
    width,
    height,
    angle: angle2,
    strokeColor,
    backgroundColor,
    fillStyle,
    strokeWidth,
    strokeStyle,
    roughness,
    opacity,
    groupIds,
    frameId,
    index,
    roundness,
    seed: rest.seed ?? randomInteger(),
    version: rest.version || 1,
    versionNonce: rest.versionNonce ?? 0,
    isDeleted: false,
    boundElements,
    updated: timestamp,
    // Preserve explicit null when reconstructing a legacy element with its id.
    created: rest.created === void 0 ? timestamp : rest.created,
    link,
    locked,
    customData: rest.customData
  };
  return element;
};
var newElement = ({
  arc,
  ...opts
}) => {
  const element = _newElementBase(opts.type, opts);
  return element.type === "ellipse" ? { ...element, arc: normalizeEllipseArc(arc) } : element;
};
var normalizeStickyNoteStyle = (element) => {
  return newElementWith(element, {
    backgroundColor: normalizeStickyNoteBackgroundColor(
      element.backgroundColor
    ),
    strokeColor: normalizeStickyNoteStrokeColor(element.strokeColor),
    fillStyle: "solid"
  });
};
var normalizeStickyNoteGeometry = (element) => {
  const width = Math.max(element.width, STICKY_NOTE_MIN_SIZE);
  const baseHeight = Math.max(
    element.baseHeight || element.height || DEFAULT_STICKY_NOTE_SIZE,
    STICKY_NOTE_MIN_SIZE
  );
  return newElementWith(element, {
    width,
    height: Math.max(element.height, baseHeight),
    baseHeight
  });
};
var newStickyNoteElement = (opts) => {
  const base = _newElementBase("stickynote", opts);
  return normalizeStickyNoteStyle({
    ...base,
    baseHeight: opts.baseHeight ?? base.height
  });
};
var newEmbeddableElement = (opts) => {
  return _newElementBase("embeddable", opts);
};
var newIframeElement = (opts) => {
  return {
    ..._newElementBase("iframe", opts)
  };
};
var newFrameElement = (opts) => {
  const frameElement = newElementWith(
    {
      ..._newElementBase("frame", opts),
      type: "frame",
      name: opts?.name || null
    },
    {}
  );
  return frameElement;
};
var newMagicFrameElement = (opts) => {
  const frameElement = newElementWith(
    {
      ..._newElementBase("magicframe", opts),
      type: "magicframe",
      name: opts?.name || null
    },
    {}
  );
  return frameElement;
};
var getTextAnchorRatios = (opts) => ({
  x: opts.textAlign === "center" ? 0.5 : opts.textAlign === "right" ? 1 : 0,
  y: opts.verticalAlign === VERTICAL_ALIGN.MIDDLE ? 0.5 : opts.verticalAlign === VERTICAL_ALIGN.BOTTOM ? 1 : 0
});
var getTextElementPositionOffsets = (opts, metrics) => {
  const ratios = getTextAnchorRatios(opts);
  return {
    x: metrics.width * ratios.x,
    y: metrics.height * ratios.y
  };
};
var newTextElement = (opts) => {
  const fontFamily = opts.fontFamily || DEFAULT_FONT_FAMILY;
  const fontSize = opts.fontSize || DEFAULT_FONT_SIZE;
  const lineHeight = opts.lineHeight || getLineHeight(fontFamily);
  const text = normalizeText(opts.text);
  const metrics = measureText(
    text,
    getFontString({ fontFamily, fontSize }),
    lineHeight,
    opts.renderEnvironment
  );
  const textAlign = opts.textAlign || DEFAULT_TEXT_ALIGN;
  const verticalAlign = opts.verticalAlign || DEFAULT_VERTICAL_ALIGN;
  const offsets = getTextElementPositionOffsets(
    { textAlign, verticalAlign },
    metrics
  );
  const textElementProps = {
    ..._newElementBase("text", opts),
    text,
    fontSize,
    baseFontSize: opts.baseFontSize ?? null,
    fontFamily,
    textAlign,
    verticalAlign,
    x: opts.x - offsets.x,
    y: opts.y - offsets.y,
    width: metrics.width,
    height: metrics.height,
    containerId: opts.containerId || null,
    originalText: opts.originalText ?? text,
    autoResize: opts.autoResize ?? true,
    lineHeight,
    labelPosition: opts.labelPosition ?? null
  };
  const textElement = newElementWith(
    textElementProps,
    {}
  );
  return textElement;
};
var newFreeDrawElement = (opts) => {
  return {
    ..._newElementBase(opts.type, opts),
    points: opts.points || [],
    pressures: opts.pressures || [],
    simulatePressure: opts.simulatePressure,
    strokeOptions: opts.strokeOptions ?? {
      variability: "variable",
      streamline: DEFAULT_STROKE_STREAMLINE
    }
  };
};
var newLinearElement = (opts) => {
  const element = {
    ..._newElementBase(opts.type, opts),
    points: opts.points || [],
    startBinding: null,
    endBinding: null,
    startArrowhead: null,
    endArrowhead: null
  };
  if (isLineElement(element)) {
    const lineElement = {
      ...element,
      polygon: opts.polygon ?? false
    };
    return lineElement;
  }
  return element;
};
var newArrowElement = (opts) => {
  if (opts.elbowed) {
    return {
      ..._newElementBase(opts.type, opts),
      points: opts.points || [],
      startBinding: null,
      endBinding: null,
      startArrowhead: opts.startArrowhead || null,
      endArrowhead: opts.endArrowhead || null,
      elbowed: true,
      fixedSegments: opts.fixedSegments || [],
      startIsSpecial: false,
      endIsSpecial: false
    };
  }
  return {
    ..._newElementBase(opts.type, opts),
    points: opts.points || [],
    startBinding: null,
    endBinding: null,
    startArrowhead: opts.startArrowhead || null,
    endArrowhead: opts.endArrowhead || null,
    elbowed: false
  };
};
var newImageElement = (opts) => {
  return {
    ..._newElementBase("image", opts),
    // in the future we'll support changing stroke color for some SVG elements,
    // and `transparent` will likely mean "use original colors of the image"
    strokeColor: "transparent",
    status: opts.status ?? "pending",
    fileId: opts.fileId ?? null,
    scale: opts.scale ?? [1, 1],
    crop: opts.crop ?? null
  };
};

// packages/element/src/bucketFill.ts
init_define_import_meta_env();

// packages/element/src/cropElement.ts
init_define_import_meta_env();

// packages/element/src/resizeElements.ts
init_define_import_meta_env();

// packages/element/src/distribute.ts
init_define_import_meta_env();

// packages/element/src/dragElements.ts
init_define_import_meta_env();

// packages/element/src/duplicate.ts
init_define_import_meta_env();

// packages/element/src/sortElements.ts
init_define_import_meta_env();

// packages/element/src/elementLink.ts
init_define_import_meta_env();

// packages/element/src/embeddable.ts
init_define_import_meta_env();

// packages/element/src/flowchart.ts
init_define_import_meta_env();

// packages/element/src/arrows/focus.ts
init_define_import_meta_env();

// packages/element/src/image.ts
init_define_import_meta_env();

// packages/element/src/listMarker.ts
init_define_import_meta_env();
var LAST_ALPHA_ORDINAL = "h".charCodeAt(0) - "a".charCodeAt(0) + 1;
var MAX_ORDINAL = {
  decimal: 42,
  alpha: 9,
  // i. (then switching to roman)
  roman: 99
};
var toRoman = (value) => ["", "x", "xx", "xxx", "xl", "l", "lx", "lxx", "lxxx", "xc"][Math.floor(value / 10)] + ["", "i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix"][value % 10];
var ROMAN_VALUES = new Map(
  Array.from({ length: MAX_ORDINAL.roman }, (_, index) => [
    toRoman(index + 1),
    index + 1
  ])
);

// packages/element/src/positionElementsOnGrid.ts
init_define_import_meta_env();

// packages/element/src/renderElement.ts
init_define_import_meta_env();
var IMAGE_PLACEHOLDER_SRC = `data:${MIME_TYPES.svg},${encodeURIComponent(
  `<svg aria-hidden="true" focusable="false" data-prefix="fas" data-icon="image" class="svg-inline--fa fa-image fa-w-16" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path fill="#888" d="M464 448H48c-26.51 0-48-21.49-48-48V112c0-26.51 21.49-48 48-48h416c26.51 0 48 21.49 48 48v288c0 26.51-21.49 48-48 48zM112 120c-30.928 0-56 25.072-56 56s25.072 56 56 56 56-25.072 56-56-25.072-56-56-56zM64 384h384V272l-87.515-87.515c-4.686-4.686-12.284-4.686-16.971 0L208 320l-55.515-55.515c-4.686-4.686-12.284-4.686-16.971 0L64 336v48z"></path></svg>`
)}`;
var IMAGE_ERROR_PLACEHOLDER_SRC = `data:${MIME_TYPES.svg},${encodeURIComponent(
  `<svg viewBox="0 0 668 668" xmlns="http://www.w3.org/2000/svg" xml:space="preserve" style="fill-rule:evenodd;clip-rule:evenodd;stroke-linejoin:round;stroke-miterlimit:2"><path d="M464 448H48c-26.51 0-48-21.49-48-48V112c0-26.51 21.49-48 48-48h416c26.51 0 48 21.49 48 48v288c0 26.51-21.49 48-48 48ZM112 120c-30.928 0-56 25.072-56 56s25.072 56 56 56 56-25.072 56-56-25.072-56-56-56ZM64 384h384V272l-87.515-87.515c-4.686-4.686-12.284-4.686-16.971 0L208 320l-55.515-55.515c-4.686-4.686-12.284-4.686-16.971 0L64 336v48Z" style="fill:#888;fill-rule:nonzero" transform="matrix(.81709 0 0 .81709 124.825 145.825)"/><path d="M256 8C119.034 8 8 119.033 8 256c0 136.967 111.034 248 248 248s248-111.034 248-248S392.967 8 256 8Zm130.108 117.892c65.448 65.448 70 165.481 20.677 235.637L150.47 105.216c70.204-49.356 170.226-44.735 235.638 20.676ZM125.892 386.108c-65.448-65.448-70-165.481-20.677-235.637L361.53 406.784c-70.203 49.356-170.226 44.736-235.638-20.676Z" style="fill:#888;fill-rule:nonzero" transform="matrix(.30366 0 0 .30366 506.822 60.065)"/></svg>`
)}`;

// packages/element/src/resizeTest.ts
init_define_import_meta_env();

// packages/element/src/transformHandles.ts
init_define_import_meta_env();

// packages/element/src/Scene.ts
init_define_import_meta_env();
var import_lodash = __toESM(require_lodash(), 1);
var getNonDeletedElements2 = (allElements) => {
  const elementsMap = /* @__PURE__ */ new Map();
  const elements = [];
  for (const element of allElements) {
    if (!element.isDeleted) {
      elements.push(element);
      elementsMap.set(
        element.id,
        element
      );
    }
  }
  return { elementsMap, elements };
};
var validateIndicesThrottled = (0, import_lodash.default)(
  (elements) => {
    if (isDevEnv() || isTestEnv() || window?.DEBUG_FRACTIONAL_INDICES) {
      validateFractionalIndices(elements, {
        // throw only in dev & test, to remain functional on `DEBUG_FRACTIONAL_INDICES`
        shouldThrow: isDevEnv() || isTestEnv(),
        includeBoundTextValidation: true
      });
    }
  },
  1e3 * 60,
  { leading: true, trailing: false }
);
var hashSelectionOpts = (opts) => {
  const keys = ["includeBoundTextElement", "includeElementsInFrames"];
  let hash = "";
  for (const key of keys) {
    hash += `${key}:${opts[key] ? "1" : "0"}`;
  }
  return hash;
};
var Scene = class {
  // ---------------------------------------------------------------------------
  // instance methods/props
  // ---------------------------------------------------------------------------
  callbacks = /* @__PURE__ */ new Set();
  nonDeletedElements = [];
  nonDeletedElementsMap = toBrandedType(
    /* @__PURE__ */ new Map()
  );
  // ideally all elements within the scene should be wrapped around with `Ordered` type, but right now there is no real benefit doing so
  elements = [];
  nonDeletedFramesLikes = [];
  frames = [];
  elementsMap = toBrandedType(/* @__PURE__ */ new Map());
  selectedElementsCache = {
    selectedElementIds: null,
    elements: null,
    cache: /* @__PURE__ */ new Map()
  };
  /**
   * Random integer regenerated each scene update.
   *
   * Does not relate to elements versions, it's only a renderer
   * cache-invalidation nonce at the moment.
   */
  sceneNonce;
  getSceneNonce() {
    return this.sceneNonce;
  }
  getNonDeletedElementsMap() {
    return this.nonDeletedElementsMap;
  }
  getElementsIncludingDeleted() {
    return this.elements;
  }
  getElementsMapIncludingDeleted() {
    return this.elementsMap;
  }
  getNonDeletedElements() {
    return this.nonDeletedElements;
  }
  getFramesIncludingDeleted() {
    return this.frames;
  }
  constructor(elements = null, options) {
    if (elements) {
      this.replaceAllElements(elements, options);
    }
  }
  getSelectedElements(opts) {
    const hash = hashSelectionOpts(opts);
    const elements = opts?.elements || this.nonDeletedElements;
    if (this.selectedElementsCache.elements === elements && this.selectedElementsCache.selectedElementIds === opts.selectedElementIds) {
      const cached = this.selectedElementsCache.cache.get(hash);
      if (cached) {
        return cached;
      }
    } else if (opts?.elements == null) {
      this.selectedElementsCache.cache.clear();
    }
    const selectedElements = getSelectedElements(
      elements,
      { selectedElementIds: opts.selectedElementIds },
      opts
    );
    if (opts?.elements == null) {
      this.selectedElementsCache.selectedElementIds = opts.selectedElementIds;
      this.selectedElementsCache.elements = this.nonDeletedElements;
      this.selectedElementsCache.cache.set(hash, selectedElements);
    }
    return selectedElements;
  }
  getNonDeletedFramesLikes() {
    return this.nonDeletedFramesLikes;
  }
  getElement(id) {
    return this.elementsMap.get(id) || null;
  }
  getNonDeletedElement(id) {
    const element = this.getElement(id);
    if (element && isNonDeletedElement(element)) {
      return element;
    }
    return null;
  }
  /**
   * A utility method to help with updating all scene elements, with the added
   * performance optimization of not renewing the array if no change is made.
   *
   * Maps all current excalidraw elements, invoking the callback for each
   * element. The callback should either return a new mapped element, or the
   * original element if no changes are made. If no changes are made to any
   * element, this results in a no-op. Otherwise, the newly mapped elements
   * are set as the next scene's elements.
   *
   * @returns whether a change was made
   */
  mapElements(iteratee) {
    let didChange = false;
    const newElements = this.elements.map((element) => {
      const nextElement = iteratee(element);
      if (nextElement !== element) {
        didChange = true;
      }
      return nextElement;
    });
    if (didChange) {
      this.replaceAllElements(newElements);
    }
    return didChange;
  }
  replaceAllElements(nextElements, options) {
    const _nextElements = toArray(nextElements);
    const nextFrameLikes = [];
    if (!options?.skipValidation) {
      validateIndicesThrottled(_nextElements);
    }
    this.elements = syncInvalidIndices(_nextElements);
    for (const element of this.elements) {
      const prevElement = this.elementsMap.get(element.id);
      if (prevElement && prevElement !== element) {
        ShapeCache.inherit(prevElement, element);
      }
    }
    this.elementsMap.clear();
    this.elements.forEach((element) => {
      if (isFrameLikeElement(element)) {
        nextFrameLikes.push(element);
      }
      this.elementsMap.set(element.id, element);
    });
    const nonDeletedElements = getNonDeletedElements2(this.elements);
    this.nonDeletedElements = nonDeletedElements.elements;
    this.nonDeletedElementsMap = nonDeletedElements.elementsMap;
    this.frames = nextFrameLikes;
    this.nonDeletedFramesLikes = getNonDeletedElements2(this.frames).elements;
    this.triggerUpdate();
  }
  triggerUpdate() {
    this.sceneNonce = randomInteger();
    for (const callback of Array.from(this.callbacks)) {
      callback();
    }
  }
  onUpdate(cb) {
    if (this.callbacks.has(cb)) {
      throw new Error();
    }
    this.callbacks.add(cb);
    return () => {
      this.callbacks.delete(cb);
    };
  }
  destroy() {
    this.elements = [];
    this.nonDeletedElements = [];
    this.nonDeletedFramesLikes = [];
    this.frames = [];
    this.elementsMap.clear();
    this.selectedElementsCache.selectedElementIds = null;
    this.selectedElementsCache.elements = null;
    this.selectedElementsCache.cache.clear();
    this.callbacks.clear();
  }
  /** low-level - generally use app.insertNewElements() */
  insertElementsAtIndex(elements, index) {
    if (!elements.length) {
      return;
    }
    if (index === null) {
      index = this.elements.length;
    }
    if (!Number.isFinite(index) || index < 0) {
      throw new Error(
        "insertElementAtIndex can only be called with index >= 0"
      );
    }
    const nextElements = [
      ...this.elements.slice(0, index),
      ...elements,
      ...this.elements.slice(index)
    ];
    syncMovedIndices(nextElements, arrayToMap(elements));
    this.replaceAllElements(nextElements);
  }
  /** low-level - generally use app.insertNewElement() */
  insertElement = (element) => {
    this.insertElementsAtIndex([element], null);
  };
  getElementIndex(elementId) {
    return this.elements.findIndex((element) => element.id === elementId);
  }
  getContainerElement = (element) => {
    if (!element) {
      return null;
    }
    if (element.containerId) {
      return this.getElement(element.containerId) || null;
    }
    return null;
  };
  getElementsFromId = (id) => {
    const elementsMap = this.getNonDeletedElementsMap();
    const el = elementsMap.get(id);
    if (el) {
      return [el];
    }
    return getElementsInGroup(elementsMap, id);
  };
  // Mutate an element with passed updates and trigger the component to update. Make sure you
  // are calling it either from a React event handler or within unstable_batchedUpdates().
  mutateElement(element, updates, options = {
    informMutation: true,
    isDragging: false
  }) {
    const elementsMap = this.getNonDeletedElementsMap();
    const { version: prevVersion } = element;
    const { version: nextVersion } = mutateElement(
      element,
      elementsMap,
      updates,
      options
    );
    if (
      // skip if the element is not in the scene (i.e. selection)
      this.elementsMap.has(element.id) && // skip if the element's version hasn't changed, as mutateElement returned the same element
      prevVersion !== nextVersion && options.informMutation
    ) {
      this.triggerUpdate();
    }
    return element;
  }
};

// packages/element/src/showSelectedShapeActions.ts
init_define_import_meta_env();

// packages/element/src/transform.ts
init_define_import_meta_env();
var DEFAULT_LINEAR_ELEMENT_PROPS = {
  width: 100,
  height: 0
};
var DEFAULT_DIMENSION = 100;
var bindTextToContainer = (container, textProps, scene, renderEnvironment) => {
  const stickyInk = isStickyNoteElement(container) ? normalizeStickyNoteStrokeColor(
    textProps.strokeColor && !isTransparent(textProps.strokeColor) ? textProps.strokeColor : container.strokeColor
  ) : null;
  const textElement = newTextElement({
    x: 0,
    y: 0,
    textAlign: TEXT_ALIGN.CENTER,
    verticalAlign: VERTICAL_ALIGN.MIDDLE,
    ...textProps,
    containerId: container.id,
    strokeColor: stickyInk ?? (textProps.strokeColor || container.strokeColor),
    // normalized as `restore` does
    labelPosition: isArrowElement(container) ? isFiniteNumber(textProps.labelPosition) ? clamp(textProps.labelPosition, 0, 1) : DEFAULT_BOUND_TEXT_LABEL_POSITION : null,
    // normalized as `restore` does: arrow labels aren't rotated
    ...isArrowElement(container) && { angle: 0 },
    renderEnvironment
  });
  Object.assign(container, {
    boundElements: (container.boundElements || []).concat({
      type: "text",
      id: textElement.id
    }),
    ...stickyInk && stickyInk !== container.strokeColor ? { strokeColor: stickyInk } : null
  });
  if (!isArrowElement(container)) {
    redrawTextBoundingBox(textElement, container, scene, renderEnvironment);
  }
  return [container, textElement];
};
var getArrowEndShapePosition = (arrow, startOrEnd, type, width, height) => {
  const { points } = arrow;
  const [endPoint, nextPoint] = startOrEnd === "start" ? [points[0], points[1]] : [points[points.length - 1], points[points.length - 2]];
  let dx = nextPoint ? endPoint[0] - nextPoint[0] : 0;
  let dy = nextPoint ? endPoint[1] - nextPoint[1] : 0;
  const length = Math.hypot(dx, dy);
  if (length) {
    dx /= length;
    dy /= length;
  } else {
    dx = startOrEnd === "start" ? -1 : 1;
  }
  const a2 = width / 2;
  const b2 = height / 2;
  let distance3;
  if (type === "ellipse" || type === "diamond") {
    const denominator = type === "ellipse" ? Math.hypot(b2 * dx, a2 * dy) : b2 * Math.abs(dx) + a2 * Math.abs(dy);
    distance3 = denominator ? a2 * b2 / denominator : 0;
  } else {
    distance3 = Math.min(
      dx ? a2 / Math.abs(dx) : Infinity,
      dy ? b2 / Math.abs(dy) : Infinity
    );
  }
  return {
    x: arrow.x + endPoint[0] + dx * distance3 - a2,
    y: arrow.y + endPoint[1] + dy * distance3 - b2
  };
};
var bindLinearElementToElement = (linearElement, start, end, elementStore, scene, zoom, renderEnvironment) => {
  let startBoundElement;
  let endBoundElement;
  Object.assign(linearElement, {
    startBinding: linearElement?.startBinding || null,
    endBinding: linearElement.endBinding || null
  });
  if (start) {
    const width = start?.width ?? DEFAULT_DIMENSION;
    const height = start?.height ?? DEFAULT_DIMENSION;
    let existingElement;
    if (start.id) {
      existingElement = elementStore.getElement(start.id);
      if (!existingElement) {
        console.error(`No element for start binding with id ${start.id} found`);
      }
    }
    const startType = existingElement ? existingElement.type : start.type;
    const startPosition = getArrowEndShapePosition(
      linearElement,
      "start",
      startType,
      width,
      height
    );
    const startX = start.x || startPosition.x;
    const startY = start.y || startPosition.y;
    if (startType) {
      if (startType === "text") {
        let text = "";
        if (existingElement && existingElement.type === "text") {
          text = existingElement.text;
        } else if (start.type === "text") {
          text = start.text;
        }
        if (!text) {
          console.error(
            `No text found for start binding text element for ${linearElement.id}`
          );
        }
        startBoundElement = newTextElement({
          x: startX,
          y: startY,
          type: "text",
          ...existingElement,
          ...start,
          text,
          renderEnvironment
        });
        const position = getArrowEndShapePosition(
          linearElement,
          "start",
          "text",
          startBoundElement.width,
          startBoundElement.height
        );
        Object.assign(startBoundElement, {
          x: start.x || position.x,
          y: start.y || position.y
        });
      } else {
        switch (startType) {
          case "rectangle":
          case "ellipse":
          case "diamond": {
            startBoundElement = newElement({
              x: startX,
              y: startY,
              width,
              height,
              ...existingElement,
              ...start,
              type: startType
            });
            break;
          }
          default: {
            assertNever(
              linearElement,
              `Unhandled element start type "${start.type}"`,
              true
            );
          }
        }
      }
      bindBindingElement(
        linearElement,
        startBoundElement,
        "orbit",
        "start",
        scene,
        zoom
      );
    }
  }
  if (end) {
    const height = end?.height ?? DEFAULT_DIMENSION;
    const width = end?.width ?? DEFAULT_DIMENSION;
    let existingElement;
    if (end.id) {
      existingElement = elementStore.getElement(end.id);
      if (!existingElement) {
        console.error(`No element for end binding with id ${end.id} found`);
      }
    }
    const endType = existingElement ? existingElement.type : end.type;
    const endPosition = getArrowEndShapePosition(
      linearElement,
      "end",
      endType,
      width,
      height
    );
    const endX = end.x || endPosition.x;
    const endY = end.y || endPosition.y;
    if (endType) {
      if (endType === "text") {
        let text = "";
        if (existingElement && existingElement.type === "text") {
          text = existingElement.text;
        } else if (end.type === "text") {
          text = end.text;
        }
        if (!text) {
          console.error(
            `No text found for end binding text element for ${linearElement.id}`
          );
        }
        endBoundElement = newTextElement({
          x: endX,
          y: endY,
          type: "text",
          ...existingElement,
          ...end,
          text,
          renderEnvironment
        });
        const position = getArrowEndShapePosition(
          linearElement,
          "end",
          "text",
          endBoundElement.width,
          endBoundElement.height
        );
        Object.assign(endBoundElement, {
          // an existing text keeps its x, as it always has
          x: end.x || (existingElement ? endBoundElement.x : position.x),
          y: end.y || position.y
        });
      } else {
        switch (endType) {
          case "rectangle":
          case "ellipse":
          case "diamond": {
            endBoundElement = newElement({
              x: endX,
              y: endY,
              width,
              height,
              ...existingElement,
              ...end,
              type: endType
            });
            break;
          }
          default: {
            assertNever(
              linearElement,
              `Unhandled element end type "${endType}"`,
              true
            );
          }
        }
      }
      bindBindingElement(
        linearElement,
        endBoundElement,
        "orbit",
        "end",
        scene,
        zoom
      );
    }
  }
  return {
    linearElement,
    startBoundElement,
    endBoundElement
  };
};
var ElementStore = class {
  excalidrawElements = /* @__PURE__ */ new Map();
  add = (ele) => {
    if (!ele) {
      return;
    }
    this.excalidrawElements.set(ele.id, ele);
  };
  getElements = () => {
    return syncInvalidIndices(
      Array.from(this.excalidrawElements.values())
    );
  };
  getElementsMap = () => {
    return toBrandedType(
      arrayToMap(this.getElements())
    );
  };
  getElement = (id) => {
    return this.excalidrawElements.get(id);
  };
};
var clampLabelPositionOffEnds = (arrow, label, labelPosition, elementsMap) => {
  if (labelPosition > PRECISION && labelPosition < 1 - PRECISION) {
    return labelPosition;
  }
  const length = LinearElementEditor.getPathLength(arrow, elementsMap);
  const margin = (from, to, arrowhead) => {
    const [dx, dy] = vectorNormalize(vectorFromPoint(to, from));
    return (Math.abs(dx) * label.width + Math.abs(dy) * label.height) / 2 + (arrowhead ? getArrowheadSize(arrowhead) : 0);
  };
  const { points } = arrow;
  const min = margin(points[0], points[1], arrow.startArrowhead) / length;
  const max = 1 - margin(
    points[points.length - 1],
    points[points.length - 2],
    arrow.endArrowhead
  ) / length;
  return min < max ? clamp(labelPosition, min, max) : 0.5;
};
var convertToExcalidrawElements = (elementsSkeleton, opts) => {
  if (!elementsSkeleton) {
    return [];
  }
  const elements = cloneJSON(elementsSkeleton);
  const elementStore = new ElementStore();
  const elementsWithIds = /* @__PURE__ */ new Map();
  const oldToNewElementIdMap = /* @__PURE__ */ new Map();
  const created = getUpdatedTimestamp();
  for (const element of elements) {
    let excalidrawElement;
    const originalId = element.id;
    if (opts?.regenerateIds !== false) {
      Object.assign(element, { id: randomId(), created });
    }
    switch (element.type) {
      case "rectangle":
      case "ellipse":
      case "diamond": {
        const width = element?.label?.text && element.width === void 0 ? 0 : element?.width || DEFAULT_DIMENSION;
        const height = element?.label?.text && element.height === void 0 ? 0 : element?.height || DEFAULT_DIMENSION;
        excalidrawElement = newElement({
          ...element,
          width,
          height
        });
        break;
      }
      case "line": {
        const width = element.width || DEFAULT_LINEAR_ELEMENT_PROPS.width;
        const height = element.height || DEFAULT_LINEAR_ELEMENT_PROPS.height;
        excalidrawElement = newLinearElement({
          width,
          height,
          points: [pointFrom(0, 0), pointFrom(width, height)],
          ...element
        });
        break;
      }
      case "arrow": {
        const width = element.width || DEFAULT_LINEAR_ELEMENT_PROPS.width;
        const height = element.height || DEFAULT_LINEAR_ELEMENT_PROPS.height;
        excalidrawElement = newArrowElement({
          width,
          height,
          endArrowhead: "arrow",
          points: [pointFrom(0, 0), pointFrom(width, height)],
          ...element,
          type: "arrow"
        });
        Object.assign(
          excalidrawElement,
          getSizeFromPoints(excalidrawElement.points)
        );
        break;
      }
      case "text": {
        const fontFamily = element?.fontFamily || DEFAULT_FONT_FAMILY;
        const fontSize = element?.fontSize || DEFAULT_FONT_SIZE;
        const lineHeight = element?.lineHeight || getLineHeight(fontFamily);
        const text = element.text ?? "";
        const normalizedText = normalizeText(text);
        const metrics = measureText(
          normalizedText,
          getFontString({ fontFamily, fontSize }),
          lineHeight,
          opts?.renderEnvironment
        );
        excalidrawElement = newTextElement({
          width: metrics.width,
          height: metrics.height,
          fontFamily,
          fontSize,
          ...element,
          renderEnvironment: opts?.renderEnvironment
        });
        break;
      }
      case "image": {
        excalidrawElement = newImageElement({
          width: element?.width || DEFAULT_DIMENSION,
          height: element?.height || DEFAULT_DIMENSION,
          ...element
        });
        break;
      }
      case "frame": {
        excalidrawElement = newFrameElement({
          x: 0,
          y: 0,
          ...element
        });
        break;
      }
      case "magicframe": {
        excalidrawElement = newMagicFrameElement({
          x: 0,
          y: 0,
          ...element
        });
        break;
      }
      case "freedraw": {
        excalidrawElement = newFreeDrawElement({ ...element });
        break;
      }
      case "iframe": {
        excalidrawElement = newIframeElement({ ...element });
        break;
      }
      case "stickynote": {
        const width = element.width || DEFAULT_STICKY_NOTE_SIZE;
        const height = element.height || DEFAULT_STICKY_NOTE_SIZE;
        excalidrawElement = normalizeStickyNoteGeometry(
          newStickyNoteElement({
            ...element,
            type: "stickynote",
            width,
            height,
            baseHeight: element.baseHeight ?? height
          })
        );
        break;
      }
      case "embeddable": {
        excalidrawElement = newEmbeddableElement({ ...element });
        break;
      }
      default: {
        excalidrawElement = element;
        assertNever(
          element,
          `Unhandled element type "${element.type}"`,
          true
        );
      }
    }
    const existingElement = elementStore.getElement(excalidrawElement.id);
    if (existingElement) {
      console.error(`Duplicate id found for ${excalidrawElement.id}`);
    } else {
      elementStore.add(excalidrawElement);
      elementsWithIds.set(excalidrawElement.id, element);
      if (originalId) {
        oldToNewElementIdMap.set(originalId, excalidrawElement.id);
      }
    }
  }
  const elementsMap = elementStore.getElementsMap();
  const scene = new Scene(elementsMap);
  const labelPoints = /* @__PURE__ */ new Map();
  const unmeasuredArrowLabels = /* @__PURE__ */ new Map();
  for (const [id, element] of elementsWithIds) {
    const excalidrawElement = elementStore.getElement(id);
    switch (element.type) {
      case "rectangle":
      case "ellipse":
      case "diamond":
      case "stickynote":
      case "arrow": {
        if (element.label?.text) {
          let [container, text] = bindTextToContainer(
            excalidrawElement,
            element?.label,
            scene,
            opts?.renderEnvironment
          );
          elementStore.add(container);
          elementStore.add(text);
          if (isArrowElement(container)) {
            unmeasuredArrowLabels.set(text.id, [container, text]);
          }
          if (isArrowElement(container) && text.labelPosition != null) {
            const labelPoint = LinearElementEditor.getPointAtPathParameter(
              container,
              text.labelPosition,
              elementsMap
            );
            if (labelPoint) {
              labelPoints.set(text.id, labelPoint);
            }
          }
          if (isArrowElement(container)) {
            const originalStart = element.type === "arrow" ? element?.start : void 0;
            const originalEnd = element.type === "arrow" ? element?.end : void 0;
            if (originalStart && originalStart.id) {
              const newStartId = oldToNewElementIdMap.get(originalStart.id);
              if (newStartId) {
                Object.assign(originalStart, { id: newStartId });
              }
            }
            if (originalEnd && originalEnd.id) {
              const newEndId = oldToNewElementIdMap.get(originalEnd.id);
              if (newEndId) {
                Object.assign(originalEnd, { id: newEndId });
              }
            }
            const { linearElement, startBoundElement, endBoundElement } = bindLinearElementToElement(
              container,
              originalStart,
              originalEnd,
              elementStore,
              scene,
              DEFAULT_ZOOM,
              opts?.renderEnvironment
            );
            container = linearElement;
            elementStore.add(linearElement);
            elementStore.add(startBoundElement);
            elementStore.add(endBoundElement);
          }
        } else {
          switch (element.type) {
            case "arrow": {
              const { start, end } = element;
              if (start && start.id) {
                const newStartId = oldToNewElementIdMap.get(start.id);
                Object.assign(start, { id: newStartId });
              }
              if (end && end.id) {
                const newEndId = oldToNewElementIdMap.get(end.id);
                Object.assign(end, { id: newEndId });
              }
              const { linearElement, startBoundElement, endBoundElement } = bindLinearElementToElement(
                excalidrawElement,
                start,
                end,
                elementStore,
                scene,
                DEFAULT_ZOOM,
                opts?.renderEnvironment
              );
              elementStore.add(linearElement);
              elementStore.add(startBoundElement);
              elementStore.add(endBoundElement);
              break;
            }
          }
        }
        break;
      }
    }
  }
  scene.replaceAllElements(elementStore.getElementsMap());
  const placedElementsMap = scene.getNonDeletedElementsMap();
  const unboundArrowIds = /* @__PURE__ */ new Map();
  for (const arrow of scene.getNonDeletedElements()) {
    if (!isArrowElement(arrow)) {
      continue;
    }
    const extendedEnds = /* @__PURE__ */ new Map();
    const extendedEndPoints = /* @__PURE__ */ new Map();
    for (const startOrEnd of ["start", "end"]) {
      if (!isEndBoundBeyondBindingArea(
        arrow,
        startOrEnd,
        placedElementsMap,
        DEFAULT_ZOOM
      )) {
        continue;
      }
      const extendedEnd = getBoundEndExtension(
        arrow,
        startOrEnd,
        placedElementsMap
      );
      if (extendedEnd) {
        extendedEndPoints.set(startOrEnd, extendedEnd);
        extendedEnds.set(startOrEnd === "start" ? 0 : arrow.points.length - 1, {
          point: LinearElementEditor.pointFromAbsoluteCoords(
            arrow,
            extendedEnd,
            placedElementsMap
          )
        });
        continue;
      }
      const elementId = unbindBindingElement(arrow, startOrEnd, scene);
      if (elementId) {
        unboundArrowIds.set(elementId, [
          ...unboundArrowIds.get(elementId) ?? [],
          arrow.id
        ]);
      }
    }
    if (extendedEnds.size) {
      if (isElbowArrow(arrow)) {
        for (const startOrEnd of ["start", "end"]) {
          const binding = startOrEnd === "start" ? arrow.startBinding : arrow.endBinding;
          const bindableElement = binding && placedElementsMap.get(binding.elementId);
          if (!bindableElement || !isBindableElement(bindableElement)) {
            continue;
          }
          const extendedEnd = extendedEndPoints.get(startOrEnd);
          if (extendedEnd) {
            bindBindingElementToFixedPoint(
              arrow,
              bindableElement,
              startOrEnd,
              calculateFixedPointForNonElbowArrowBinding(
                arrow,
                bindableElement,
                startOrEnd,
                placedElementsMap,
                extendedEnd
              ).fixedPoint,
              scene
            );
          } else {
            bindBindingElement(
              arrow,
              bindableElement,
              binding.mode,
              startOrEnd,
              scene,
              DEFAULT_ZOOM
            );
          }
        }
      }
      LinearElementEditor.movePoints(arrow, scene, extendedEnds);
    }
    for (const startOrEnd of ["start", "end"]) {
      const binding = startOrEnd === "start" ? arrow.startBinding : arrow.endBinding;
      const bindableElement = binding && placedElementsMap.get(binding.elementId);
      if (bindableElement && isBindableElement(bindableElement)) {
        bindBindingElement(
          arrow,
          bindableElement,
          binding.mode,
          startOrEnd,
          scene,
          DEFAULT_ZOOM
        );
      }
    }
    if (![arrow.startBinding, arrow.endBinding].some(
      (binding) => binding && placedElementsMap.has(binding.elementId)
    )) {
      continue;
    }
    updateBoundArrow(
      arrow,
      scene,
      placedElementsMap,
      opts?.renderEnvironment,
      false
    );
    const label = getBoundTextElement(arrow, placedElementsMap);
    if (!label) {
      continue;
    }
    unmeasuredArrowLabels.delete(label.id);
    const labelPoint = labelPoints.get(label.id);
    if (labelPoint) {
      const labelPosition = LinearElementEditor.getPathParameterAtPoint(
        arrow,
        labelPoint,
        placedElementsMap
      );
      if (labelPosition !== null) {
        scene.mutateElement(label, {
          labelPosition: clampLabelPositionOffEnds(
            arrow,
            label,
            labelPosition,
            placedElementsMap
          )
        });
      }
    }
    scene.mutateElement(
      label,
      LinearElementEditor.getBoundTextElementPosition(
        arrow,
        label,
        placedElementsMap
      )
    );
  }
  for (const [arrow, label] of unmeasuredArrowLabels.values()) {
    redrawTextBoundingBox(label, arrow, scene, opts?.renderEnvironment);
  }
  for (const [id, element] of elementsWithIds) {
    if (element.type !== "frame" && element.type !== "magicframe") {
      continue;
    }
    const frame = elementStore.getElement(id);
    if (!frame) {
      throw new Error(`Excalidraw element with id ${id} doesn't exist`);
    }
    const childrenElements = [];
    element.children.forEach((id2) => {
      const newElementId = oldToNewElementIdMap.get(id2);
      if (!newElementId) {
        throw new Error(`Element with ${id2} wasn't mapped correctly`);
      }
      const elementInFrame = elementStore.getElement(newElementId);
      if (!elementInFrame) {
        throw new Error(`Frame element with id ${newElementId} doesn't exist`);
      }
      Object.assign(elementInFrame, { frameId: frame.id });
      [
        ...(elementInFrame.boundElements ?? []).map(({ id: id3 }) => id3),
        ...unboundArrowIds.get(elementInFrame.id) ?? []
      ].forEach((boundElementId) => {
        const ele = elementStore.getElement(boundElementId);
        if (!ele) {
          throw new Error(
            `Bound element with id ${boundElementId} doesn't exist`
          );
        }
        Object.assign(ele, { frameId: frame.id });
        childrenElements.push(ele);
      });
      childrenElements.push(elementInFrame);
    });
    let [minX, minY, maxX, maxY] = getCommonBounds(childrenElements);
    const PADDING = 10;
    minX = minX - PADDING;
    minY = minY - PADDING;
    maxX = maxX + PADDING;
    maxY = maxY + PADDING;
    const frameX = frame?.x || minX;
    const frameY = frame?.y || minY;
    const frameWidth = frame?.width || maxX - minX;
    const frameHeight = frame?.height || maxY - minY;
    Object.assign(frame, {
      x: frameX,
      y: frameY,
      width: frameWidth,
      height: frameHeight
    });
    if (isDevEnv() && element.children.length && (frame?.x || frame?.y || frame?.width || frame?.height)) {
      console.info(
        "User provided frame attributes are being considered, if you find this inaccurate, please remove any of the attributes - x, y, width and height so frame coordinates and dimensions are calculated automatically"
      );
    }
  }
  return elementStore.getElements();
};

// packages/element/src/zindex.ts
init_define_import_meta_env();

// packages/element/src/arrows/helpers.ts
init_define_import_meta_env();

// packages/element/src/arrowheads.ts
init_define_import_meta_env();

// packages/element/src/convertToShape.ts
init_define_import_meta_env();
var CLOSED_SHAPE_PROTOTYPES = [
  {
    type: "rectangle",
    hullFillRatio: 1,
    cornerTurnShare: 0.95,
    kurtosisProduct: 1.83
  },
  {
    type: "diamond",
    hullFillRatio: 0.5,
    cornerTurnShare: 0.95,
    kurtosisProduct: 3.24
  },
  {
    type: "ellipse",
    hullFillRatio: Math.PI / 4,
    cornerTurnShare: 0.55,
    kurtosisProduct: 2.25
  }
];

// excalidraw-app/deck/autoAnimator.ts
init_define_import_meta_env();

// packages/history/src/index.ts
init_define_import_meta_env();

// packages/history/src/captureUpdate.ts
init_define_import_meta_env();
var CaptureUpdateAction = {
  /**
   * Immediately undoable.
   *
   * Use for updates which should be captured.
   * Should be used for most of the local updates, except ephemerals such as dragging or resizing.
   *
   * These updates will _immediately_ make it to the local undo / redo stacks.
   */
  IMMEDIATELY: "IMMEDIATELY",
  /**
   * Never undoable.
   *
   * Use for updates which should never be recorded, such as remote updates
   * or scene initialization.
   *
   * These updates will _never_ make it to the local undo / redo stacks.
   */
  NEVER: "NEVER",
  /**
   * Eventually undoable.
   *
   * Use for updates which should not be captured immediately - likely
   * exceptions which are part of some async multi-step process. Otherwise, all
   * such updates would end up being captured with the next
   * `CaptureUpdateAction.IMMEDIATELY` - triggered either by the next `updateScene`
   * or internally by the editor.
   *
   * These updates will _eventually_ make it to the local undo / redo stacks.
   */
  EVENTUALLY: "EVENTUALLY"
};

// packages/history/src/deltaBase.ts
init_define_import_meta_env();

// packages/history/src/delta.ts
init_define_import_meta_env();

// packages/history/src/storeSnapshot.ts
init_define_import_meta_env();

// packages/history/src/store.ts
init_define_import_meta_env();

// packages/history/src/history.ts
init_define_import_meta_env();

// packages/history/src/types.ts
init_define_import_meta_env();

// excalidraw-app/deck/deckEngine.ts
init_define_import_meta_env();

// excalidraw-app/deck/themes.ts
init_define_import_meta_env();
var DECK_THEMES = {
  "sketch-light": {
    id: "sketch-light",
    name: "Sketch Studio",
    description: "Crisp Excalidraw paper with signature indigo & warm ink",
    editorTheme: "light",
    canvasBg: "#f5f5fa",
    slideBg: "#ffffff",
    pattern: "dots",
    textPrimary: "#1b1b1f",
    textMuted: "#5c5c6e",
    accent: "#6965db",
    accentSoft: "#e3e2fe",
    secondary: "#1971c2",
    secondarySoft: "#d0ebff",
    highlight: "#e8590c",
    highlightSoft: "#ffe8cc",
    cardBg: "#f8f8fc",
    cardStroke: "#6965db",
    swatches: [
      "#ffffff",
      "#f8f9fa",
      "#f1f0ff",
      "#fff9db",
      "#e7f5ff",
      "#ebfbee",
      "#fff0f6"
    ]
  },
  "midnight-ink": {
    id: "midnight-ink",
    name: "Midnight Ink",
    description: "Deep slate stage with luminous periwinkle & cyan strokes",
    editorTheme: "dark",
    // Pre-inversion value (Excalidraw dark theme applies invert(93%) hue-rotate(180deg))
    canvasBg: "#f5f5fa",
    slideBg: "#1b1c26",
    pattern: "dots",
    textPrimary: "#f1f3f5",
    textMuted: "#a6a7b8",
    accent: "#a8a5ff",
    accentSoft: "#32305c",
    secondary: "#66d9e8",
    secondarySoft: "#163d47",
    highlight: "#ffd43b",
    highlightSoft: "#4a3e14",
    cardBg: "#232534",
    cardStroke: "#a8a5ff",
    swatches: [
      "#1b1c26",
      "#121217",
      "#1f2438",
      "#1c2b2d",
      "#2b1f33",
      "#29251e"
    ]
  },
  "warm-paper": {
    id: "warm-paper",
    name: "Editorial Paper",
    description: "Creamy archival paper with terracotta & botanical ink",
    editorTheme: "light",
    canvasBg: "#f2ece1",
    slideBg: "#fbf8f1",
    pattern: "paper",
    textPrimary: "#2b2622",
    textMuted: "#6b6157",
    accent: "#d9480f",
    accentSoft: "#ffd8a8",
    secondary: "#2b8a3e",
    secondarySoft: "#d3f9d8",
    highlight: "#b02a37",
    highlightSoft: "#ffc9c9",
    cardBg: "#f5efe2",
    cardStroke: "#8c7a6b",
    swatches: [
      "#fbf8f1",
      "#f5efe2",
      "#fff4e6",
      "#ebfbee",
      "#fff0f0",
      "#ffffff"
    ]
  },
  blueprint: {
    id: "blueprint",
    name: "Blueprint",
    description: "Architectural navy drafting sheet with crisp technical lines",
    editorTheme: "dark",
    canvasBg: "#f0f4fa",
    slideBg: "#0f2342",
    pattern: "grid",
    textPrimary: "#f1f7ff",
    textMuted: "#91b4df",
    accent: "#74c0fc",
    accentSoft: "#193a6a",
    secondary: "#63e6be",
    secondarySoft: "#113d3b",
    highlight: "#ffe066",
    highlightSoft: "#423a17",
    cardBg: "#152d54",
    cardStroke: "#74c0fc",
    swatches: ["#0f2342", "#0a1628", "#132c52", "#102d3b", "#1c2541"]
  },
  chalkboard: {
    id: "chalkboard",
    name: "Chalk Studio",
    description: "Matte studio chalkboard with pastel chalk accents",
    editorTheme: "dark",
    canvasBg: "#f1f5f3",
    slideBg: "#1c2c26",
    pattern: "none",
    textPrimary: "#f4f6f0",
    textMuted: "#a4b8ae",
    accent: "#ffe066",
    accentSoft: "#403c1e",
    secondary: "#8ce99a",
    secondarySoft: "#1d3d29",
    highlight: "#ff8787",
    highlightSoft: "#452326",
    cardBg: "#243830",
    cardStroke: "#d8e2dc",
    swatches: ["#1c2c26", "#141f1b", "#22332c", "#262c22", "#1e262e"]
  },
  "swiss-mono": {
    id: "swiss-mono",
    name: "Swiss Mono",
    description: "High-contrast minimalist paper with electric vermilion punch",
    editorTheme: "light",
    canvasBg: "#e9ecef",
    slideBg: "#fcfcfd",
    pattern: "grid",
    textPrimary: "#111111",
    textMuted: "#555555",
    accent: "#e03131",
    accentSoft: "#ffe3e3",
    secondary: "#212529",
    secondarySoft: "#e9ecef",
    highlight: "#f08c00",
    highlightSoft: "#fff3bf",
    cardBg: "#f1f3f5",
    cardStroke: "#111111",
    swatches: ["#fcfcfd", "#f1f3f5", "#ffffff", "#ffe3e3", "#fff3bf"]
  }
};
var DECK_THEME_LIST = Object.values(DECK_THEMES);
var getDeckTheme = (id) => DECK_THEMES[id] ?? DECK_THEMES["sketch-light"];

// excalidraw-app/deck/types.ts
init_define_import_meta_env();
var SLIDE_DIMENSIONS = {
  "16:9": { width: 1280, height: 720 },
  "4:3": { width: 1024, height: 768 }
};
var DEFAULT_SLIDE_DATA = {
  isSlide: true,
  order: 0,
  transition: "spatial-swoop",
  transitionDuration: 720,
  flightArc: 0.36,
  easing: "expo-out",
  notes: "",
  backgroundColor: "#ffffff",
  pattern: "dots",
  skip: false
};
var getSlideCustomData = (element) => {
  const raw = element.customData?.excalideck;
  return raw && typeof raw === "object" ? raw : void 0;
};
var getElementDeckData = (element) => {
  const raw = element.customData?.excalideck;
  return raw && typeof raw === "object" ? raw : {};
};

// excalidraw-app/deck/deckEngine.ts
var CANVAS_GAP_X = 240;
var CANVAS_GAP_Y = 200;
var resolveSlides = (elements, defaultSettings) => {
  const nonDeleted = elements.filter(
    (el) => !el.isDeleted
  );
  const frames = nonDeleted.filter(isFrameLikeElement);
  if (!frames.length) {
    return [];
  }
  const childrenByFrame = /* @__PURE__ */ new Map();
  for (const el of nonDeleted) {
    if (el.frameId && !isFrameLikeElement(el)) {
      const list = childrenByFrame.get(el.frameId);
      if (list) {
        list.push(el);
      } else {
        childrenByFrame.set(el.frameId, [el]);
      }
    }
  }
  const theme = defaultSettings ? getDeckTheme(defaultSettings.themeId) : void 0;
  const rawSlides = frames.map((frame, idx) => {
    const raw = getSlideCustomData(frame);
    const hasExplicitOrder = typeof raw?.order === "number";
    const data = {
      ...DEFAULT_SLIDE_DATA,
      backgroundColor: theme?.slideBg ?? DEFAULT_SLIDE_DATA.backgroundColor,
      pattern: theme?.pattern ?? DEFAULT_SLIDE_DATA.pattern,
      ...raw,
      isSlide: true,
      order: hasExplicitOrder ? raw.order : idx * 100
    };
    const slideElements = childrenByFrame.get(frame.id) ?? [];
    let maxStep = 0;
    const stepCounts = /* @__PURE__ */ new Map();
    for (const el of slideElements) {
      if (el.type === "text" && el.containerId) {
        continue;
      }
      const step = Math.max(0, Math.floor(getElementDeckData(el).step ?? 0));
      if (step > maxStep) {
        maxStep = step;
      }
      stepCounts.set(step, (stepCounts.get(step) ?? 0) + 1);
    }
    return {
      frame,
      data,
      hasExplicitOrder,
      elements: slideElements,
      maxStep,
      stepCounts
    };
  });
  rawSlides.sort((a2, b2) => {
    if (a2.hasExplicitOrder && b2.hasExplicitOrder) {
      if (a2.data.order !== b2.data.order) {
        return a2.data.order - b2.data.order;
      }
    }
    if (a2.hasExplicitOrder !== b2.hasExplicitOrder) {
      return a2.hasExplicitOrder ? -1 : 1;
    }
    const rowA = Math.round(a2.frame.y / 350);
    const rowB = Math.round(b2.frame.y / 350);
    if (rowA !== rowB) {
      return rowA - rowB;
    }
    return a2.frame.x - b2.frame.x;
  });
  return rawSlides.map((item, index) => ({
    id: item.frame.id,
    frame: item.frame,
    title: item.frame.name?.trim() || `Slide ${index + 1}`,
    index,
    data: { ...item.data, order: index },
    elements: item.elements,
    maxStep: item.maxStep,
    stepCounts: item.stepCounts
  }));
};
var arrangeSlidesSpatially = (api, preset, settings) => {
  const elements = api.getSceneElements();
  const slides = resolveSlides(elements, settings);
  if (!slides.length) {
    return;
  }
  const dims = SLIDE_DIMENSIONS[settings.aspectRatio];
  const stepX = dims.width + CANVAS_GAP_X;
  const stepY = dims.height + CANVAS_GAP_Y;
  const deltas = /* @__PURE__ */ new Map();
  slides.forEach((slide, idx) => {
    let targetX = 0;
    let targetY = 0;
    if (preset === "strip") {
      targetX = idx * stepX;
      targetY = 0;
    } else if (preset === "grid") {
      const cols = Math.max(2, Math.ceil(Math.sqrt(slides.length)));
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      targetX = col * stepX;
      targetY = row * stepY;
    } else if (preset === "diagonal") {
      targetX = idx * (dims.width * 0.92 + 160);
      targetY = idx * (dims.height * 0.55 + 110);
    } else if (preset === "spiral") {
      if (idx === 0) {
        targetX = 0;
        targetY = 0;
      } else {
        const angle2 = idx * 1.15;
        const radiusX = 1050 + idx * 520;
        const radiusY = 680 + idx * 340;
        targetX = Math.round(Math.cos(angle2) * radiusX);
        targetY = Math.round(Math.sin(angle2) * radiusY);
      }
    }
    deltas.set(slide.id, {
      dx: targetX - slide.frame.x,
      dy: targetY - slide.frame.y
    });
  });
  const next = elements.map((el) => {
    const delta = isFrameLikeElement(el) ? deltas.get(el.id) : el.frameId ? deltas.get(el.frameId) : void 0;
    if (!delta || delta.dx === 0 && delta.dy === 0) {
      return el;
    }
    return {
      ...el,
      x: el.x + delta.dx,
      y: el.y + delta.dy,
      version: el.version + 1,
      versionNonce: Math.floor(Math.random() * 2 ** 31)
    };
  });
  api.updateScene({
    elements: syncInvalidIndices(next),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY
  });
};
var applyThemeAndMasterToDeck = (api, settings, options) => {
  const theme = getDeckTheme(settings.themeId);
  const updateSurfaces = options?.updateSlideSurfaces ?? true;
  const syncMaster = options?.syncMasterOverlays ?? true;
  let elements = [...api.getSceneElements()];
  if (syncMaster) {
    elements = elements.filter((el) => !getElementDeckData(el).isMasterElement);
  }
  const slides = resolveSlides(elements, settings);
  if (updateSurfaces) {
    const slideOrderMap = new Map(slides.map((s) => [s.id, s.index]));
    elements = elements.map((el) => {
      const canonicalOrder = slideOrderMap.get(el.id);
      if (canonicalOrder === void 0 || !isFrameLikeElement(el)) {
        return el;
      }
      const existing = getSlideCustomData(el) ?? {};
      return {
        ...el,
        customData: {
          ...el.customData,
          excalideck: {
            ...DEFAULT_SLIDE_DATA,
            ...existing,
            order: canonicalOrder,
            isSlide: true,
            backgroundColor: theme.slideBg,
            pattern: theme.pattern
          }
        },
        version: el.version + 1,
        versionNonce: Math.floor(Math.random() * 2 ** 31)
      };
    });
  }
  if (syncMaster && slides.length > 0) {
    const masterSkeletons = [];
    const total = slides.length;
    slides.forEach((slide, idx) => {
      const f = slide.frame;
      if (settings.footerText.trim()) {
        masterSkeletons.push({
          type: "text",
          x: f.x + 42,
          y: f.y + f.height - 38,
          text: settings.footerText.trim(),
          fontSize: 15,
          fontFamily: FONT_FAMILY.Nunito,
          strokeColor: theme.textMuted,
          opacity: 70,
          frameId: f.id,
          locked: true,
          customData: {
            excalideck: {
              step: 0,
              entrance: "none",
              isMasterElement: true,
              masterRole: "footer"
            }
          }
        });
      }
      if (settings.showSlideNumbers) {
        const numLabel = `${String(idx + 1).padStart(2, "0")} / ${String(
          total
        ).padStart(2, "0")}`;
        masterSkeletons.push({
          type: "text",
          x: f.x + f.width - 96,
          y: f.y + f.height - 38,
          text: numLabel,
          fontSize: 15,
          fontFamily: FONT_FAMILY["Comic Shanns"],
          strokeColor: theme.accent,
          opacity: 85,
          frameId: f.id,
          locked: true,
          customData: {
            excalideck: {
              step: 0,
              entrance: "none",
              isMasterElement: true,
              masterRole: "slide-number"
            }
          }
        });
      }
    });
    if (masterSkeletons.length) {
      const converted = convertToExcalidrawElements(masterSkeletons, {
        regenerateIds: true
      });
      const byFrame = /* @__PURE__ */ new Map();
      for (const el of converted) {
        if (el.frameId) {
          const arr = byFrame.get(el.frameId) ?? [];
          arr.push(el);
          byFrame.set(el.frameId, arr);
        }
      }
      const rebuilt = [];
      for (const el of elements) {
        if (isFrameLikeElement(el)) {
          const extras = byFrame.get(el.id);
          if (extras) {
            rebuilt.push(...extras);
          }
        }
        rebuilt.push(el);
      }
      elements = rebuilt;
    }
  }
  api.updateScene({
    elements: syncInvalidIndices(elements),
    appState: {
      theme: theme.editorTheme,
      viewBackgroundColor: theme.canvasBg
    },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY
  });
};

// excalidraw-app/deck/autoAnimator.ts
var getBox = (el) => {
  let x1 = el.x;
  let y1 = el.y;
  let x2 = el.x + el.width;
  let y2 = el.y + el.height;
  if ((isLinearElement(el) || isFreeDrawElement(el)) && el.points.length > 0) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const pt of el.points) {
      if (pt[0] < minX) {
        minX = pt[0];
      }
      if (pt[1] < minY) {
        minY = pt[1];
      }
      if (pt[0] > maxX) {
        maxX = pt[0];
      }
      if (pt[1] > maxY) {
        maxY = pt[1];
      }
    }
    x1 = el.x + minX;
    y1 = el.y + minY;
    x2 = el.x + maxX;
    y2 = el.y + maxY;
  }
  const w = Math.max(1, x2 - x1);
  const h = Math.max(1, y2 - y1);
  return {
    el,
    x1,
    y1,
    x2,
    y2,
    cx: (x1 + x2) / 2,
    cy: (y1 + y2) / 2,
    w,
    h,
    area: w * h
  };
};
var isContainedInside = (inner, outer) => {
  if (inner.el.id === outer.el.id) {
    return false;
  }
  if (inner.area >= outer.area * 0.85) {
    return false;
  }
  const pad = 16;
  return inner.cx >= outer.x1 - pad && inner.cx <= outer.x2 + pad && inner.cy >= outer.y1 - pad && inner.cy <= outer.y2 + pad && inner.x1 >= outer.x1 - 28 && inner.x2 <= outer.x2 + 28 && inner.y1 >= outer.y1 - 28 && inner.y2 <= outer.y2 + 28;
};
var distanceToBox = (px, py, box) => {
  const dx = Math.max(box.x1 - px, 0, px - box.x2);
  const dy = Math.max(box.y1 - py, 0, py - box.y2);
  return Math.hypot(dx, dy);
};
var boxGapDistance = (a2, b2) => {
  const dx = Math.max(a2.x1 - b2.x2, b2.x1 - a2.x2, 0);
  const dy = Math.max(a2.y1 - b2.y2, b2.y1 - a2.y2, 0);
  return Math.hypot(dx, dy);
};
var getConnectorEndpoints = (el) => {
  const pts = el.points;
  const start = pts[0] ?? [0, 0];
  const end = pts[pts.length - 1] ?? [el.width, el.height];
  return {
    sx: el.x + start[0],
    sy: el.y + start[1],
    ex: el.x + end[0],
    ey: el.y + end[1]
  };
};
var getElementLabelText = (el, elementsMap) => {
  if (isTextElement(el)) {
    return el.text.trim();
  }
  const bound = getBoundTextElement(el, elementsMap);
  return bound?.text.trim() ?? "";
};
var normalizeMatchTokens = (text) => text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length >= 2);
var textSimilarity = (a2, b2) => {
  if (!a2 || !b2) {
    return 0;
  }
  if (a2.toLowerCase() === b2.toLowerCase()) {
    return 1;
  }
  const tokA = new Set(normalizeMatchTokens(a2));
  const tokB = new Set(normalizeMatchTokens(b2));
  if (!tokA.size || !tokB.size) {
    return 0;
  }
  let shared = 0;
  for (const t of tokA) {
    if (tokB.has(t)) {
      shared++;
    }
  }
  return shared / Math.min(tokA.size, tokB.size);
};
var analyzeAndChoreographSlide = (slide, elementsMap, options, magicLinkedIds = /* @__PURE__ */ new Set()) => {
  const { style, pacing } = options;
  const intensity = options.intensity ?? "balanced";
  const maxBeats = options.maxBeats ?? (intensity === "minimal" ? 0 : intensity === "light" ? 2 : intensity === "cinematic" ? 6 : style === "calm" ? 2 : 3);
  const frame = slide.frame;
  const frameArea = Math.max(1, frame.width * frame.height);
  const topLevel = slide.elements.filter(
    (el) => !(el.type === "text" && el.containerId) && !getElementDeckData(el).isMasterElement
  );
  const patches = /* @__PURE__ */ new Map();
  if (!topLevel.length) {
    return { elementPatches: patches, drawOnCount: 0, maxStep: 0 };
  }
  const boxes = /* @__PURE__ */ new Map();
  for (const el of topLevel) {
    boxes.set(el.id, getBox(el));
  }
  const roles = /* @__PURE__ */ new Map();
  let heroTitleBox = null;
  let heroTitleFontSize = 0;
  let bestTitleScore = -1;
  for (const el of topLevel) {
    if (!isTextElement(el)) {
      continue;
    }
    const b2 = boxes.get(el.id);
    const relY = (b2.y1 - frame.y) / Math.max(1, frame.height);
    if (relY > 0.45) {
      continue;
    }
    const score = el.fontSize * (1.25 - relY);
    if (el.fontSize >= 28 && score > bestTitleScore) {
      bestTitleScore = score;
      heroTitleBox = b2;
      heroTitleFontSize = el.fontSize;
    }
  }
  for (const el of topLevel) {
    const b2 = boxes.get(el.id);
    const relY = (b2.y1 - frame.y) / Math.max(1, frame.height);
    const areaFrac = b2.area / frameArea;
    if (heroTitleBox && el.id === heroTitleBox.el.id) {
      roles.set(el.id, "hero-title");
      continue;
    }
    if (isFreeDrawElement(el)) {
      roles.set(el.id, "doodle");
      continue;
    }
    if (isArrowElement(el) || isLinearElement(el)) {
      const isHorizontal = b2.w > b2.h * 4;
      if (!isArrowElement(el) && isHorizontal && heroTitleBox && Math.abs(b2.y1 - heroTitleBox.y2) < 55) {
        roles.set(el.id, "title-rule");
      } else {
        roles.set(el.id, "connector");
      }
      continue;
    }
    if (el.type === "stickynote") {
      roles.set(el.id, "sticky");
      continue;
    }
    if (isTextElement(el)) {
      if (el.text.trim() === "\u201C" || el.text.trim() === "\u201D" || el.fontSize >= 80) {
        roles.set(el.id, "quote");
      } else if (heroTitleBox && b2.y1 >= heroTitleBox.y1 && b2.y1 - heroTitleBox.y2 < 110 && el.fontSize < heroTitleFontSize) {
        roles.set(el.id, "subtitle");
      } else {
        roles.set(el.id, "text-body");
      }
      continue;
    }
    if (relY < 0.22 && b2.h <= frame.height * 0.11 && b2.w <= frame.width * 0.36) {
      roles.set(el.id, "badge");
    } else if (areaFrac > 0.36 && (el.type === "rectangle" || el.type === "ellipse")) {
      const bound = getBoundTextElement(el, elementsMap);
      if (bound && (bound.fontFamily === 3 || bound.text.includes("{"))) {
        roles.set(el.id, "code-card");
      } else {
        roles.set(el.id, "backdrop");
      }
    } else {
      const bound = getBoundTextElement(el, elementsMap);
      if (bound && bound.fontFamily === 3 && bound.text.split("\n").length >= 3) {
        roles.set(el.id, "code-card");
      } else {
        roles.set(el.id, "node");
      }
    }
  }
  const nodes = topLevel.filter((el) => {
    const r = roles.get(el.id);
    return r !== "badge" && r !== "hero-title" && r !== "subtitle" && r !== "title-rule" && r !== "backdrop" && r !== "connector" && r !== "doodle";
  });
  const nodeIds = new Set(nodes.map((n) => n.id));
  const connectors = topLevel.filter((el) => roles.get(el.id) === "connector");
  const doodles = topLevel.filter((el) => roles.get(el.id) === "doodle");
  const parentContainer = /* @__PURE__ */ new Map();
  const sortedByAreaDesc = [...nodes].sort(
    (a2, b2) => boxes.get(b2.id).area - boxes.get(a2.id).area
  );
  for (const inner of nodes) {
    const innerBox = boxes.get(inner.id);
    let bestParent = null;
    for (const candidate of sortedByAreaDesc) {
      if (candidate.id === inner.id) {
        continue;
      }
      if (isTextElement(candidate)) {
        continue;
      }
      const outerBox = boxes.get(candidate.id);
      if (isContainedInside(innerBox, outerBox)) {
        if (!bestParent || outerBox.area < bestParent.area) {
          bestParent = outerBox;
        }
      }
    }
    if (bestParent) {
      parentContainer.set(inner.id, bestParent.el.id);
    }
  }
  const rootNodes = nodes.filter((n) => !parentContainer.has(n.id));
  const rootNodeIds = new Set(rootNodes.map((n) => n.id));
  const outgoing = /* @__PURE__ */ new Map();
  const inDegree = /* @__PURE__ */ new Map();
  const connectorEdges = /* @__PURE__ */ new Map();
  for (const n of rootNodes) {
    outgoing.set(n.id, []);
    inDegree.set(n.id, 0);
  }
  const resolveEndpointNode = (boundId, px, py) => {
    if (boundId) {
      const lifted = parentContainer.get(boundId) ?? boundId;
      if (rootNodeIds.has(lifted)) {
        return lifted;
      }
    }
    let closestId = null;
    let closestDist = 75;
    for (const n of rootNodes) {
      const d = distanceToBox(px, py, boxes.get(n.id));
      if (d < closestDist) {
        closestDist = d;
        closestId = n.id;
      }
    }
    return closestId;
  };
  for (const conn of connectors) {
    if (!isLinearElement(conn)) {
      continue;
    }
    const { sx, sy, ex, ey } = getConnectorEndpoints(conn);
    const startBound = isArrowElement(conn) ? conn.startBinding?.elementId : void 0;
    const endBound = isArrowElement(conn) ? conn.endBinding?.elementId : void 0;
    const fromId = resolveEndpointNode(startBound, sx, sy);
    const toId = resolveEndpointNode(endBound, ex, ey);
    connectorEdges.set(conn.id, { from: fromId, to: toId });
    if (fromId && toId && fromId !== toId) {
      outgoing.get(fromId)?.push({ to: toId, connectorId: conn.id });
      inDegree.set(toId, (inDegree.get(toId) ?? 0) + 1);
    }
  }
  const totalGraphEdges = [...outgoing.values()].reduce(
    (sum, list) => sum + list.length,
    0
  );
  const waveOf = /* @__PURE__ */ new Map();
  for (const el of topLevel) {
    const r = roles.get(el.id);
    if (r === "badge" || r === "hero-title" || r === "subtitle" || r === "title-rule" || r === "backdrop" || r === "quote") {
      waveOf.set(el.id, 0);
    }
  }
  for (const id of magicLinkedIds) {
    if (boxes.has(id)) {
      waveOf.set(id, 0);
    }
  }
  const remainingRoots = rootNodes.filter((n) => !waveOf.has(n.id));
  if (intensity === "minimal") {
    const wholeEntrance = style === "calm" ? "fade" : style === "kinetic" ? "zoom" : "pop";
    const wholeDuration = style === "calm" ? 380 : 360;
    for (const el of topLevel) {
      const role = roles.get(el.id) ?? "node";
      const isHeader = role === "badge" || role === "hero-title" || role === "subtitle" || role === "title-rule" || role === "backdrop" || role === "quote";
      const entrance = magicLinkedIds.has(el.id) ? "none" : isHeader ? style === "calm" ? "fade" : "slide-up" : wholeEntrance;
      const delay = entrance === "none" ? 0 : isHeader ? 0 : 75;
      const existing = getElementDeckData(el);
      patches.set(el.id, {
        ...existing,
        step: 0,
        entrance,
        duration: entrance === "none" ? 0 : wholeDuration,
        delay
      });
      const bound = getBoundTextElement(el, elementsMap);
      if (bound) {
        patches.set(bound.id, {
          ...getElementDeckData(bound),
          step: 0,
          entrance,
          duration: entrance === "none" ? 0 : wholeDuration,
          delay
        });
      }
    }
    return { elementPatches: patches, drawOnCount: 0, maxStep: 0 };
  }
  if (intensity === "light") {
    const adj = /* @__PURE__ */ new Map();
    for (const n of remainingRoots) {
      adj.set(n.id, /* @__PURE__ */ new Set());
    }
    for (const edge of connectorEdges.values()) {
      if (edge.from && edge.to && adj.has(edge.from) && adj.has(edge.to)) {
        adj.get(edge.from).add(edge.to);
        adj.get(edge.to).add(edge.from);
      }
    }
    for (let i = 0; i < remainingRoots.length; i++) {
      const a2 = remainingRoots[i];
      const boxA = boxes.get(a2.id);
      for (let j = i + 1; j < remainingRoots.length; j++) {
        const b2 = remainingRoots[j];
        const sharedGroup = a2.groupIds.some((g) => b2.groupIds.includes(g));
        const nearby = boxGapDistance(boxA, boxes.get(b2.id)) <= 95;
        if (sharedGroup || nearby) {
          adj.get(a2.id).add(b2.id);
          adj.get(b2.id).add(a2.id);
        }
      }
    }
    const seen = /* @__PURE__ */ new Set();
    const islands = [];
    for (const n of remainingRoots) {
      if (seen.has(n.id)) {
        continue;
      }
      const comp = [];
      const stack = [n.id];
      seen.add(n.id);
      while (stack.length) {
        const cur = stack.pop();
        const found = remainingRoots.find((r) => r.id === cur);
        if (found) {
          comp.push(found);
        }
        for (const nxt of adj.get(cur) ?? []) {
          if (!seen.has(nxt)) {
            seen.add(nxt);
            stack.push(nxt);
          }
        }
      }
      islands.push(comp);
    }
    islands.sort((a2, b2) => {
      const avgXa = a2.reduce((s, el) => s + boxes.get(el.id).cx, 0) / a2.length;
      const avgXb = b2.reduce((s, el) => s + boxes.get(el.id).cx, 0) / b2.length;
      const avgYa = a2.reduce((s, el) => s + boxes.get(el.id).cy, 0) / a2.length;
      const avgYb = b2.reduce((s, el) => s + boxes.get(el.id).cy, 0) / b2.length;
      const rowA = Math.floor(avgYa / 180);
      const rowB = Math.floor(avgYb / 180);
      return rowA !== rowB ? rowA - rowB : avgXa - avgXb;
    });
    islands.forEach((island, idx) => {
      const beat = Math.min(maxBeats, idx + 1);
      for (const node of island) {
        waveOf.set(node.id, beat);
      }
    });
    for (const [childId, parentId] of parentContainer.entries()) {
      waveOf.set(childId, waveOf.get(parentId) ?? 1);
    }
    for (const conn of connectors) {
      const edge = connectorEdges.get(conn.id);
      const w = edge?.from && waveOf.get(edge.from) || edge?.to && waveOf.get(edge.to) || 1;
      waveOf.set(conn.id, w);
    }
    for (const doodle of doodles) {
      const db = boxes.get(doodle.id);
      let nearestWave = 1;
      let bestDist = Infinity;
      for (const n of rootNodes) {
        const d = distanceToBox(db.cx, db.cy, boxes.get(n.id));
        if (d < bestDist) {
          bestDist = d;
          nearestWave = waveOf.get(n.id) ?? 1;
        }
      }
      waveOf.set(doodle.id, nearestWave);
    }
    const unitEntrance = style === "calm" ? "fade" : style === "kinetic" ? "zoom" : "pop";
    const unitDuration = style === "calm" ? 420 : 400;
    let lightMaxStep = 0;
    for (const el of topLevel) {
      const role = roles.get(el.id) ?? "node";
      const rawWave = waveOf.get(el.id) ?? 0;
      const step = pacing === "auto-cascade" ? 0 : rawWave;
      if (step > lightMaxStep) {
        lightMaxStep = step;
      }
      const isHeader = rawWave === 0;
      const entrance = magicLinkedIds.has(el.id) ? "none" : isHeader ? role === "backdrop" || style === "calm" || role === "subtitle" ? "fade" : "slide-up" : unitEntrance;
      const delay = entrance === "none" ? 0 : pacing === "auto-cascade" ? rawWave * 220 : 0;
      const existing = getElementDeckData(el);
      patches.set(el.id, {
        ...existing,
        step,
        entrance,
        duration: entrance === "none" ? 0 : unitDuration,
        delay
      });
      const bound = getBoundTextElement(el, elementsMap);
      if (bound) {
        patches.set(bound.id, {
          ...getElementDeckData(bound),
          step,
          entrance,
          duration: entrance === "none" ? 0 : unitDuration,
          delay
        });
      }
    }
    return { elementPatches: patches, drawOnCount: 0, maxStep: lightMaxStep };
  }
  if (totalGraphEdges >= 1 && remainingRoots.length > 0) {
    const queue = [];
    const visited = /* @__PURE__ */ new Set();
    for (const n of rootNodes) {
      if (waveOf.get(n.id) === 0) {
        queue.push(n.id);
        visited.add(n.id);
      }
    }
    const zeroIn = remainingRoots.filter((n) => (inDegree.get(n.id) ?? 0) === 0).sort((a2, b2) => {
      const ba = boxes.get(a2.id);
      const bb = boxes.get(b2.id);
      return ba.cx - bb.cx || ba.cy - bb.cy;
    });
    const hasMagicRoots = queue.length > 0;
    for (const n of zeroIn) {
      waveOf.set(n.id, hasMagicRoots ? 1 : 0);
      queue.push(n.id);
      visited.add(n.id);
    }
    let head = 0;
    while (head < queue.length) {
      const curr = queue[head++];
      const currWave = waveOf.get(curr) ?? 0;
      for (const edge of outgoing.get(curr) ?? []) {
        const nextWave = currWave + 1;
        const prev = waveOf.get(edge.to);
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          waveOf.set(edge.to, nextWave);
          queue.push(edge.to);
        } else if (prev !== void 0 && nextWave > prev && nextWave <= 6) {
          waveOf.set(edge.to, nextWave);
        }
      }
    }
    const unvisited = remainingRoots.filter((n) => !waveOf.has(n.id)).sort((a2, b2) => {
      const ba = boxes.get(a2.id);
      const bb = boxes.get(b2.id);
      const rowA = Math.floor(ba.cy / 140);
      const rowB = Math.floor(bb.cy / 140);
      return rowA !== rowB ? rowA - rowB : ba.cx - bb.cx;
    });
    const maxAssigned = Math.max(0, ...waveOf.values());
    unvisited.forEach((n, idx) => {
      waveOf.set(n.id, maxAssigned + (idx === 0 && maxAssigned === 0 ? 1 : 1));
    });
  } else if (remainingRoots.length > 0) {
    const xs = remainingRoots.map((n) => boxes.get(n.id).cx);
    const ys = remainingRoots.map((n) => boxes.get(n.id).cy);
    const spanX = Math.max(...xs) - Math.min(...xs);
    const spanY = Math.max(...ys) - Math.min(...ys);
    const isHorizontalFlow = spanX > spanY * 1.15;
    const ordered = [...remainingRoots].sort((a2, b2) => {
      const ba = boxes.get(a2.id);
      const bb = boxes.get(b2.id);
      if (isHorizontalFlow) {
        const colA = Math.floor(ba.cx / 110);
        const colB = Math.floor(bb.cx / 110);
        return colA !== colB ? colA - colB : ba.cy - bb.cy;
      }
      const rowA = Math.floor(ba.cy / 90);
      const rowB = Math.floor(bb.cy / 90);
      return rowA !== rowB ? rowA - rowB : ba.cx - bb.cx;
    });
    const groupWave = /* @__PURE__ */ new Map();
    let nextBeat = ordered.length === 1 ? 0 : 1;
    const isCoverLike = heroTitleBox !== null && heroTitleFontSize >= 48 && ordered.length <= 4 && totalGraphEdges === 0;
    for (const n of ordered) {
      const primaryGroup = n.groupIds[0];
      if (primaryGroup && groupWave.has(primaryGroup)) {
        waveOf.set(n.id, groupWave.get(primaryGroup));
        continue;
      }
      const assigned = isCoverLike ? 0 : nextBeat;
      waveOf.set(n.id, assigned);
      if (primaryGroup) {
        groupWave.set(primaryGroup, assigned);
      }
      if (!isCoverLike) {
        nextBeat++;
      }
    }
  }
  for (const [childId, parentId] of parentContainer.entries()) {
    waveOf.set(childId, waveOf.get(parentId) ?? 0);
  }
  for (const conn of connectors) {
    const edge = connectorEdges.get(conn.id);
    if (edge?.to && waveOf.has(edge.to)) {
      waveOf.set(conn.id, waveOf.get(edge.to));
    } else if (edge?.from && waveOf.has(edge.from)) {
      waveOf.set(conn.id, waveOf.get(edge.from));
    } else {
      waveOf.set(conn.id, 1);
    }
  }
  for (const doodle of doodles) {
    const db = boxes.get(doodle.id);
    let nearestWave = 1;
    let bestDist = Infinity;
    for (const n of rootNodes) {
      const d = distanceToBox(db.cx, db.cy, boxes.get(n.id));
      if (d < bestDist) {
        bestDist = d;
        nearestWave = waveOf.get(n.id) ?? 1;
      }
    }
    waveOf.set(doodle.id, nearestWave);
  }
  const distinctNonZero = [...new Set([...waveOf.values()].filter((w) => w > 0))].sort(
    (a2, b2) => a2 - b2
  );
  const compressedWave = /* @__PURE__ */ new Map();
  compressedWave.set(0, 0);
  distinctNonZero.forEach((rawWave, idx) => {
    if (distinctNonZero.length <= maxBeats) {
      compressedWave.set(rawWave, idx + 1);
    } else {
      const bucket = Math.min(
        maxBeats,
        Math.floor(idx / distinctNonZero.length * maxBeats) + 1
      );
      compressedWave.set(rawWave, bucket);
    }
  });
  const stepBuckets = /* @__PURE__ */ new Map();
  for (const el of topLevel) {
    const rawW = waveOf.get(el.id) ?? 0;
    const finalStep = pacing === "auto-cascade" ? 0 : compressedWave.get(rawW) ?? 0;
    const list = stepBuckets.get(finalStep) ?? [];
    list.push(el);
    stepBuckets.set(finalStep, list);
  }
  const pickEffect = (el, role, indexInStep) => {
    const b2 = boxes.get(el.id);
    const relX = (b2.cx - frame.x) / Math.max(1, frame.width);
    if (magicLinkedIds.has(el.id)) {
      return { entrance: "none", duration: 0 };
    }
    if (role === "title-rule" || role === "doodle") {
      return {
        entrance: "draw-on",
        duration: style === "kinetic" ? 480 : 640
      };
    }
    if (role === "connector") {
      return {
        entrance: style === "calm" ? "wipe-right" : "draw-on",
        duration: style === "kinetic" ? 460 : 620
      };
    }
    if (role === "backdrop") {
      return { entrance: "fade", duration: 420 };
    }
    if (role === "badge") {
      return {
        entrance: style === "calm" ? "fade" : "pop",
        duration: 420
      };
    }
    if (role === "hero-title") {
      if (style === "whiteboard") {
        return { entrance: "draw-on", duration: 760 };
      }
      if (style === "calm") {
        return { entrance: "fade", duration: 480 };
      }
      return { entrance: "slide-up", duration: 520 };
    }
    if (role === "subtitle") {
      return {
        entrance: style === "whiteboard" ? "wipe-right" : "fade",
        duration: 460
      };
    }
    if (role === "quote") {
      return {
        entrance: style === "calm" ? "fade" : "draw-on",
        duration: 820
      };
    }
    if (role === "sticky") {
      return {
        entrance: style === "calm" ? "fade" : style === "kinetic" ? "spin-in" : "pop",
        duration: 480
      };
    }
    if (role === "code-card") {
      return {
        entrance: style === "kinetic" ? "zoom" : "fade",
        duration: 480
      };
    }
    switch (style) {
      case "whiteboard":
        return {
          entrance: el.type === "image" ? "fade" : "draw-on",
          duration: isTextElement(el) ? 620 : 680
        };
      case "kinetic": {
        if (el.type === "ellipse" || el.type === "diamond") {
          return { entrance: indexInStep % 2 === 0 ? "pop" : "spin-in", duration: 460 };
        }
        if (relX < 0.34) {
          return { entrance: "slide-right", duration: 440 };
        }
        if (relX > 0.66) {
          return { entrance: "slide-left", duration: 440 };
        }
        return { entrance: "zoom", duration: 450 };
      }
      case "calm": {
        if (isTextElement(el)) {
          return { entrance: "fade", duration: 460 };
        }
        return {
          entrance: indexInStep % 2 === 0 ? "fade" : "slide-up",
          duration: 500
        };
      }
      case "editorial-sketch":
      default: {
        if (el.type === "diamond" || el.type === "ellipse") {
          return { entrance: "pop", duration: 480 };
        }
        if (intensity === "cinematic" && el.type === "rectangle" && el.fillStyle === "hachure") {
          return { entrance: "draw-on", duration: 640 };
        }
        if (el.type === "rectangle") {
          if (relX < 0.36 && b2.w < frame.width * 0.5) {
            return { entrance: "slide-right", duration: 460 };
          }
          if (relX > 0.64 && b2.w < frame.width * 0.5) {
            return { entrance: "slide-left", duration: 460 };
          }
          return { entrance: "slide-up", duration: 480 };
        }
        if (isTextElement(el)) {
          return { entrance: "slide-up", duration: 460 };
        }
        return { entrance: "pop", duration: 480 };
      }
    }
  };
  let drawOnCount = 0;
  let maxStep = 0;
  for (const [step, bucket] of stepBuckets.entries()) {
    if (step > maxStep) {
      maxStep = step;
    }
    const rolePriority = (el) => {
      const r = roles.get(el.id) ?? "node";
      if (r === "backdrop") {
        return 0;
      }
      if (r === "badge") {
        return 1;
      }
      if (r === "hero-title" || r === "quote") {
        return 2;
      }
      if (r === "title-rule") {
        return 3;
      }
      if (r === "subtitle") {
        return 4;
      }
      if (r === "connector") {
        return 5;
      }
      if (parentContainer.has(el.id)) {
        return 8;
      }
      if (r === "doodle") {
        return 9;
      }
      return 6;
    };
    bucket.sort((a2, b2) => {
      if (pacing === "auto-cascade") {
        const wa = waveOf.get(a2.id) ?? 0;
        const wb = waveOf.get(b2.id) ?? 0;
        if (wa !== wb) {
          return wa - wb;
        }
      }
      const pa = rolePriority(a2);
      const pb = rolePriority(b2);
      if (pa !== pb) {
        return pa - pb;
      }
      return boxes.get(a2.id).cx - boxes.get(b2.id).cx;
    });
    const staggerStep = pacing === "auto-cascade" ? intensity === "balanced" ? 125 : style === "kinetic" ? 125 : 170 : intensity === "balanced" ? 70 : style === "kinetic" ? 75 : 105;
    bucket.forEach((el, idx) => {
      const role = roles.get(el.id) ?? "node";
      const { entrance, duration } = pickEffect(el, role, idx);
      if (entrance === "draw-on") {
        drawOnCount++;
      }
      const hasSameBeatIncomingArrow = role === "node" && bucket.some(
        (other) => roles.get(other.id) === "connector" && connectorEdges.get(other.id)?.to === el.id
      );
      const baseDelay = idx * staggerStep + (hasSameBeatIncomingArrow ? 180 : 0);
      const existing = getElementDeckData(el);
      const nextMeta = {
        ...existing,
        step,
        entrance,
        duration,
        delay: entrance === "none" ? 0 : Math.min(baseDelay, 2400)
      };
      patches.set(el.id, nextMeta);
      const bound = getBoundTextElement(el, elementsMap);
      if (bound) {
        patches.set(bound.id, {
          ...getElementDeckData(bound),
          step,
          entrance,
          duration,
          delay: nextMeta.delay
        });
      }
    });
  }
  return { elementPatches: patches, drawOnCount, maxStep };
};
var runAutomaticaAnimator = (api, settings, options, targetSlideId) => {
  const elements = api.getSceneElements();
  const elementsMap = new Map(
    elements.map((el) => [el.id, el])
  );
  const allSlides = resolveSlides(elements, settings);
  if (!allSlides.length) {
    return {
      slidesAnimated: 0,
      elementsAnimated: 0,
      drawOnCount: 0,
      magicMovePairs: 0,
      transitionsUpdated: 0,
      maxStepOnFirstSlide: 0
    };
  }
  const targetSlides = targetSlideId ? allSlides.filter((s) => s.id === targetSlideId) : allSlides;
  const elementPatches = /* @__PURE__ */ new Map();
  const slidePatches = /* @__PURE__ */ new Map();
  const magicLinkedBySlide = /* @__PURE__ */ new Map();
  let magicMovePairs = 0;
  let transitionsUpdated = 0;
  if (!targetSlideId && options.choreographTransitions !== false && allSlides.length > 1) {
    for (let i = 0; i < allSlides.length - 1; i++) {
      const slideA = allSlides[i];
      const slideB = allSlides[i + 1];
      const candA = slideA.elements.filter(
        (el) => !(el.type === "text" && el.containerId) && !getElementDeckData(el).isMasterElement && !isLinearElement(el)
      );
      const candB = slideB.elements.filter(
        (el) => !(el.type === "text" && el.containerId) && !getElementDeckData(el).isMasterElement && !isLinearElement(el)
      );
      const usedB = /* @__PURE__ */ new Set();
      let pairCountForEdge = 0;
      for (const elA of candA) {
        const existingMagicA = getElementDeckData(elA).magicId;
        const labelA = getElementLabelText(elA, elementsMap);
        let matchB;
        if (existingMagicA) {
          matchB = candB.find(
            (b2) => !usedB.has(b2.id) && getElementDeckData(b2).magicId === existingMagicA
          );
        }
        if (!matchB && labelA) {
          let bestScore = 0.55;
          for (const b2 of candB) {
            if (usedB.has(b2.id) || b2.type !== elA.type) {
              continue;
            }
            const sim = textSimilarity(labelA, getElementLabelText(b2, elementsMap));
            if (sim > bestScore) {
              bestScore = sim;
              matchB = b2;
            }
          }
        }
        if (matchB) {
          usedB.add(matchB.id);
          const sharedId = existingMagicA || getElementDeckData(matchB).magicId || `auto-mm-${elA.id.slice(0, 6)}`;
          const prevA = elementPatches.get(elA.id) ?? getElementDeckData(elA);
          const prevB = elementPatches.get(matchB.id) ?? getElementDeckData(matchB);
          elementPatches.set(elA.id, { ...prevA, magicId: sharedId });
          elementPatches.set(matchB.id, { ...prevB, magicId: sharedId });
          const setB = magicLinkedBySlide.get(slideB.id) ?? /* @__PURE__ */ new Set();
          setB.add(matchB.id);
          magicLinkedBySlide.set(slideB.id, setB);
          pairCountForEdge++;
          magicMovePairs++;
        }
      }
      const dx = slideB.frame.x - slideA.frame.x;
      const dy = slideB.frame.y - slideA.frame.y;
      const dist2 = Math.hypot(dx, dy);
      const sizeRatio = slideB.frame.width * slideB.frame.height / Math.max(1, slideA.frame.width * slideA.frame.height);
      let transition;
      let flightArc = 0.36;
      let duration = 760;
      let easing = "expo-out";
      const intensity = options.intensity ?? "balanced";
      if (pairCountForEdge >= 2) {
        transition = "magic-move";
        flightArc = 0.16;
        duration = options.style === "kinetic" ? 860 : 980;
        easing = "ease-in-out";
      } else if (intensity === "minimal") {
        transition = "spatial-glide";
        flightArc = 0.06;
        duration = 560;
        easing = "expo-out";
      } else if (intensity === "light") {
        transition = "spatial-glide";
        flightArc = 0.14;
        duration = 640;
        easing = "expo-out";
      } else if (sizeRatio < 0.7 || sizeRatio > 1.4) {
        transition = "zoom-dive";
        flightArc = 0.58;
        duration = 880;
        easing = "expo-out";
      } else if (options.style === "calm") {
        transition = "spatial-glide";
        flightArc = 0.08;
        duration = 680;
        easing = "ease-in-out";
      } else if (Math.abs(dy) < 120 && dist2 < slideA.frame.width * 1.45) {
        transition = options.style === "kinetic" ? "spatial-swoop" : "spatial-glide";
        flightArc = options.style === "kinetic" ? 0.34 : 0.12;
        duration = 680;
        easing = "expo-out";
      } else {
        transition = "spatial-swoop";
        flightArc = Math.min(0.56, 0.28 + dist2 / 4e3 * 0.25);
        duration = options.style === "kinetic" ? 740 : 840;
        easing = "expo-out";
      }
      slidePatches.set(slideB.id, {
        transition,
        flightArc,
        transitionDuration: duration,
        easing
      });
      transitionsUpdated++;
    }
  }
  let totalDrawOn = 0;
  let firstMaxStep = 0;
  targetSlides.forEach((slide, idx) => {
    const linked = new Set(magicLinkedBySlide.get(slide.id) ?? []);
    if (slide.data.transition === "magic-move") {
      for (const el of slide.elements) {
        if (getElementDeckData(el).magicId) {
          linked.add(el.id);
        }
      }
    }
    const result = analyzeAndChoreographSlide(
      slide,
      elementsMap,
      options,
      linked
    );
    totalDrawOn += result.drawOnCount;
    if (idx === 0) {
      firstMaxStep = result.maxStep;
    }
    for (const [elId, patch] of result.elementPatches.entries()) {
      const mergedMagic = elementPatches.get(elId)?.magicId;
      elementPatches.set(elId, {
        ...patch,
        ...mergedMagic ? { magicId: mergedMagic } : {}
      });
    }
  });
  const slideOrderMap = new Map(allSlides.map((s) => [s.id, s.index]));
  const nextElements = elements.map((el) => {
    if (isFrameLikeElement(el)) {
      const sPatch = slidePatches.get(el.id);
      const canonicalOrder = slideOrderMap.get(el.id);
      const existing = getSlideCustomData(el) ?? {};
      const needsOrderLock = canonicalOrder !== void 0 && existing.order !== canonicalOrder;
      if (!sPatch && !needsOrderLock) {
        return el;
      }
      return {
        ...el,
        customData: {
          ...el.customData,
          excalideck: {
            ...DEFAULT_SLIDE_DATA,
            ...existing,
            ...canonicalOrder !== void 0 ? { order: canonicalOrder } : {},
            ...sPatch ?? {},
            isSlide: true
          }
        },
        version: el.version + 1,
        versionNonce: Math.floor(Math.random() * 2 ** 31)
      };
    }
    const ePatch = elementPatches.get(el.id);
    if (!ePatch) {
      return el;
    }
    return {
      ...el,
      customData: {
        ...el.customData,
        excalideck: ePatch
      },
      version: el.version + 1,
      versionNonce: Math.floor(Math.random() * 2 ** 31)
    };
  });
  api.updateScene({
    elements: syncInvalidIndices(nextElements),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY
  });
  return {
    slidesAnimated: targetSlides.length,
    elementsAnimated: elementPatches.size,
    drawOnCount: totalDrawOn,
    magicMovePairs,
    transitionsUpdated,
    maxStepOnFirstSlide: firstMaxStep
  };
};

// excalidraw-app/deck/deckChecker.ts
init_define_import_meta_env();
var getElementRect = (el) => {
  let x1 = el.x;
  let y1 = el.y;
  let x2 = el.x + el.width;
  let y2 = el.y + el.height;
  if ((isLinearElement(el) || isFreeDrawElement(el)) && el.points.length > 0) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const pt of el.points) {
      if (pt[0] < minX) {
        minX = pt[0];
      }
      if (pt[1] < minY) {
        minY = pt[1];
      }
      if (pt[0] > maxX) {
        maxX = pt[0];
      }
      if (pt[1] > maxY) {
        maxY = pt[1];
      }
    }
    x1 = el.x + minX;
    y1 = el.y + minY;
    x2 = el.x + maxX;
    y2 = el.y + maxY;
  }
  const w = Math.max(0, x2 - x1);
  const h = Math.max(0, y2 - y1);
  return {
    x1,
    y1,
    x2,
    y2,
    w,
    h,
    cx: (x1 + x2) / 2,
    cy: (y1 + y2) / 2,
    area: w * h
  };
};
var isContainedWithin = (inner, outer) => {
  if (inner.area <= 0 || outer.area <= 0) {
    return false;
  }
  if (inner.area >= outer.area * 0.85) {
    return false;
  }
  const pad = 12;
  return inner.x1 >= outer.x1 - pad && inner.x2 <= outer.x2 + pad && inner.y1 >= outer.y1 - pad && inner.y2 <= outer.y2 + pad;
};
var shortLabel = (el, elementsMap) => {
  if (isTextElement(el)) {
    const clean = el.text.replace(/\s+/g, " ").trim();
    return clean ? `"${clean.slice(0, 32)}${clean.length > 32 ? "\u2026" : ""}"` : el.id;
  }
  const bound = getBoundTextElement(el, elementsMap);
  if (bound?.text.trim()) {
    const clean = bound.text.replace(/\s+/g, " ").trim();
    return `${el.type}("${clean.slice(0, 28)}${clean.length > 28 ? "\u2026" : ""}")`;
  }
  return `${el.type}#${el.id.slice(0, 8)}`;
};
var estimateTextMetrics = (text, fontSize, fontFamily, lineHeight, maxWidthPx) => {
  const avgCharFactor = fontFamily === 3 ? 0.62 : fontFamily === 5 ? 0.56 : 0.54;
  const charW = fontSize * avgCharFactor;
  const rawLines = (text || "").replace(/\r\n/g, "\n").split("\n");
  let totalLines = 0;
  let maxLineWidth = 0;
  let longestUnbreakableWordPx = 0;
  for (const line3 of rawLines) {
    if (!line3.length) {
      totalLines += 1;
      continue;
    }
    const words = line3.split(/(\s+)/);
    for (const w of words) {
      if (w.trim().length > 0) {
        const wPx = w.length * charW;
        if (wPx > longestUnbreakableWordPx) {
          longestUnbreakableWordPx = wPx;
        }
      }
    }
    const linePx = line3.length * charW;
    if (!maxWidthPx || maxWidthPx <= 0 || linePx <= maxWidthPx) {
      totalLines += 1;
      if (linePx > maxLineWidth) {
        maxLineWidth = linePx;
      }
    } else {
      let currentW = 0;
      let wrappedLines = 1;
      for (const token of line3.split(/\s+/)) {
        const tokenW = token.length * charW;
        const spaceW = currentW > 0 ? charW : 0;
        if (currentW > 0 && currentW + spaceW + tokenW > maxWidthPx) {
          maxLineWidth = Math.max(maxLineWidth, currentW);
          wrappedLines += 1;
          currentW = tokenW;
        } else {
          currentW += spaceW + tokenW;
        }
      }
      maxLineWidth = Math.max(maxLineWidth, currentW);
      totalLines += wrappedLines;
    }
  }
  const effectiveLineHeight = fontSize * (lineHeight || 1.25);
  return {
    estimatedWidth: Math.round(maxLineWidth),
    estimatedHeight: Math.round(Math.max(1, totalLines) * effectiveLineHeight),
    lineCount: Math.max(1, totalLines),
    longestUnbreakableWordPx: Math.round(longestUnbreakableWordPx)
  };
};
var getContainerInnerPadding = (containerType, w, h) => {
  if (containerType === "diamond") {
    return { availW: Math.max(16, w * 0.62 - 12), availH: Math.max(16, h * 0.62 - 12) };
  }
  if (containerType === "ellipse") {
    return { availW: Math.max(16, w * 0.72 - 12), availH: Math.max(16, h * 0.72 - 12) };
  }
  return { availW: Math.max(16, w - 16), availH: Math.max(16, h - 14) };
};
var checkDeckScene = (elements, settings, options = {}) => {
  const minOverlapRatio = options.minOverlapRatio ?? 0.12;
  const minOverlapPx = options.minOverlapPx ?? 8;
  const frameTolerance = options.frameOverflowTolerancePx ?? 6;
  const minFontSize = options.minFontSizePx ?? 13;
  const nonDeleted = elements.filter(
    (el) => !el.isDeleted
  );
  const elementsMap = new Map(
    nonDeleted.map((el) => [el.id, el])
  );
  const issues = [];
  const slides = resolveSlides(nonDeleted, settings);
  if (!slides.length) {
    issues.push({
      severity: "error",
      code: "no-slides",
      slideIndex: -1,
      slideTitle: "(deck)",
      elementIds: [],
      message: "Deck contains zero slide frames.",
      suggestion: "Add at least one frame element with customData.excalideck.isSlide = true, or separate slides in Markdown with `---`."
    });
    return {
      ok: false,
      summary: {
        slides: 0,
        elements: nonDeleted.length,
        errors: 1,
        warnings: 0,
        infos: 0
      },
      slides: [],
      issues
    };
  }
  const seenOrders = /* @__PURE__ */ new Map();
  for (const el of nonDeleted) {
    if (!isFrameLikeElement(el)) {
      continue;
    }
    const order = getSlideCustomData(el)?.order;
    if (typeof order === "number") {
      const list = seenOrders.get(order) ?? [];
      list.push(el.id);
      seenOrders.set(order, list);
    }
  }
  for (const [order, ids] of seenOrders.entries()) {
    if (ids.length > 1) {
      issues.push({
        severity: "warning",
        code: "duplicate-slide-order",
        slideIndex: order,
        slideTitle: `Order ${order}`,
        elementIds: ids,
        message: `${ids.length} slide frames share duplicate explicit order=${order}.`,
        suggestion: "Assign unique sequential `customData.excalideck.order` values (0, 1, 2, ...) to guarantee deterministic slide ordering.",
        metrics: { order, count: ids.length }
      });
    }
  }
  const issueCountBySlide = /* @__PURE__ */ new Map();
  const addIssue = (issue) => {
    issues.push(issue);
    if (issue.slideIndex >= 0) {
      issueCountBySlide.set(
        issue.slideIndex,
        (issueCountBySlide.get(issue.slideIndex) ?? 0) + 1
      );
    }
  };
  for (let sIdx = 0; sIdx < slides.length; sIdx++) {
    const slide = slides[sIdx];
    const frame = slide.frame;
    const frameRect = getElementRect(frame);
    const frameArea = Math.max(1, frameRect.area);
    const userElements = slide.elements.filter(
      (el) => !getElementDeckData(el).isMasterElement
    );
    if (userElements.length === 0) {
      addIssue({
        severity: "warning",
        code: "empty-slide",
        slideIndex: sIdx,
        slideTitle: slide.title,
        elementIds: [frame.id],
        message: `Slide ${sIdx + 1} ("${slide.title}") has no content elements.`,
        suggestion: "Add visual elements inside this frame or remove the empty slide."
      });
      continue;
    }
    for (const el of userElements) {
      const isBoundLabel = isTextElement(el) && Boolean(el.containerId);
      if (isTextElement(el) && el.containerId) {
        const container = elementsMap.get(el.containerId);
        if (container && !isLinearElement(container) && !isArrowElement(container)) {
          const { availW, availH } = getContainerInnerPadding(
            container.type,
            container.width,
            container.height
          );
          const rawText = el.originalText || el.text || "";
          const est = estimateTextMetrics(
            rawText,
            el.fontSize,
            el.fontFamily,
            el.lineHeight || 1.25,
            availW
          );
          const actualHeight = Math.max(el.height || 0, est.estimatedHeight);
          const actualWidth = Math.max(el.width || 0, est.estimatedWidth);
          const verticalOverflowPx = Math.round(actualHeight - availH);
          const horizontalWordOverflowPx = Math.round(
            est.longestUnbreakableWordPx - availW
          );
          const recordedWidthOverflowPx = Math.round(actualWidth - container.width);
          if (verticalOverflowPx > 8) {
            addIssue({
              severity: "error",
              code: "clipped-text",
              slideIndex: sIdx,
              slideTitle: slide.title,
              elementIds: [container.id, el.id],
              message: `Clipped text in ${shortLabel(container, elementsMap)}: estimated text height (${actualHeight}px) exceeds container inner height (${Math.round(availH)}px) by ${verticalOverflowPx}px.`,
              suggestion: "Increase the box height, reduce fontSize, shorten copy, or split content across two slides.",
              metrics: {
                estimatedHeight: actualHeight,
                availableHeight: Math.round(availH),
                overflowPx: verticalOverflowPx,
                lineCount: est.lineCount
              }
            });
          } else if (horizontalWordOverflowPx > 10 || recordedWidthOverflowPx > 10) {
            const overflowPx = Math.max(
              horizontalWordOverflowPx,
              recordedWidthOverflowPx
            );
            addIssue({
              severity: "warning",
              code: "clipped-text",
              slideIndex: sIdx,
              slideTitle: slide.title,
              elementIds: [container.id, el.id],
              message: `Text may clip horizontally in ${shortLabel(container, elementsMap)} (overflow ~${overflowPx}px beyond ${Math.round(availW)}px width).`,
              suggestion: "Widen the container shape, shorten long words/identifiers, or decrease fontSize.",
              metrics: {
                availableWidth: Math.round(availW),
                overflowPx
              }
            });
          }
        }
      }
      if (isTextElement(el)) {
        if (el.fontSize < minFontSize) {
          addIssue({
            severity: "warning",
            code: "text-too-small",
            slideIndex: sIdx,
            slideTitle: slide.title,
            elementIds: [el.id],
            message: `Text ${shortLabel(el, elementsMap)} has fontSize ${el.fontSize}px (< ${minFontSize}px minimum for legibility).`,
            suggestion: `Increase fontSize to at least ${Math.max(16, minFontSize)}px.`,
            metrics: { fontSize: el.fontSize, minFontSize }
          });
        }
      }
      if (!isBoundLabel) {
        const rect = getElementRect(el);
        let rightEdge = rect.x2;
        let bottomEdge = rect.y2;
        if (isTextElement(el)) {
          const est = estimateTextMetrics(
            el.text || el.originalText || "",
            el.fontSize,
            el.fontFamily,
            el.lineHeight || 1.25
          );
          rightEdge = Math.max(rightEdge, rect.x1 + est.estimatedWidth);
          bottomEdge = Math.max(bottomEdge, rect.y1 + est.estimatedHeight);
        }
        const overflowLeft = Math.round(frameRect.x1 - rect.x1);
        const overflowTop = Math.round(frameRect.y1 - rect.y1);
        const overflowRight = Math.round(rightEdge - frameRect.x2);
        const overflowBottom = Math.round(bottomEdge - frameRect.y2);
        const maxOverflow = Math.max(
          overflowLeft,
          overflowTop,
          overflowRight,
          overflowBottom
        );
        if (maxOverflow > frameTolerance) {
          const edges = [];
          if (overflowLeft > frameTolerance) {
            edges.push(`left +${overflowLeft}px`);
          }
          if (overflowTop > frameTolerance) {
            edges.push(`top +${overflowTop}px`);
          }
          if (overflowRight > frameTolerance) {
            edges.push(`right +${overflowRight}px`);
          }
          if (overflowBottom > frameTolerance) {
            edges.push(`bottom +${overflowBottom}px`);
          }
          addIssue({
            severity: isTextElement(el) ? "error" : "warning",
            code: isTextElement(el) ? "clipped-text" : "out-of-frame",
            slideIndex: sIdx,
            slideTitle: slide.title,
            elementIds: [el.id],
            message: `${shortLabel(el, elementsMap)} extends past slide frame bounds (${edges.join(", ")}) and will be clipped on stage.`,
            suggestion: "Reposition or shrink the element to fit inside the slide frame with at least 36px margin.",
            metrics: {
              overflowLeft,
              overflowTop,
              overflowRight,
              overflowBottom
            }
          });
        }
      }
    }
    const boxCandidates = userElements.filter(
      (el) => !(isTextElement(el) && el.containerId) && !isArrowElement(el) && !isLinearElement(el) && !isFreeDrawElement(el)
    ).map((el) => {
      const rect = getElementRect(el);
      if (isTextElement(el)) {
        const est = estimateTextMetrics(
          el.text || el.originalText || "",
          el.fontSize,
          el.fontFamily,
          el.lineHeight || 1.25
        );
        const w = Math.max(rect.w, est.estimatedWidth);
        const h = Math.max(rect.h, est.estimatedHeight);
        return {
          el,
          rect: {
            ...rect,
            x2: rect.x1 + w,
            y2: rect.y1 + h,
            w,
            h,
            cx: rect.x1 + w / 2,
            cy: rect.y1 + h / 2,
            area: w * h
          }
        };
      }
      return { el, rect };
    }).filter(({ el, rect }) => {
      const areaFrac = rect.area / frameArea;
      if (areaFrac > 0.45 && !isTextElement(el) && !getBoundTextElement(el, elementsMap)) {
        return false;
      }
      return rect.area > 0;
    });
    for (let i = 0; i < boxCandidates.length; i++) {
      for (let j = i + 1; j < boxCandidates.length; j++) {
        const a2 = boxCandidates[i];
        const b2 = boxCandidates[j];
        if (!isTextElement(b2.el) && isContainedWithin(a2.rect, b2.rect) || !isTextElement(a2.el) && isContainedWithin(b2.rect, a2.rect)) {
          continue;
        }
        if (isTextElement(a2.el) && a2.el.fontSize >= 80 || isTextElement(b2.el) && b2.el.fontSize >= 80) {
          continue;
        }
        const ox = Math.min(a2.rect.x2, b2.rect.x2) - Math.max(a2.rect.x1, b2.rect.x1);
        const oy = Math.min(a2.rect.y2, b2.rect.y2) - Math.max(a2.rect.y1, b2.rect.y1);
        if (ox < minOverlapPx || oy < minOverlapPx) {
          continue;
        }
        const interArea = ox * oy;
        const smallerArea = Math.max(1, Math.min(a2.rect.area, b2.rect.area));
        const ratio = interArea / smallerArea;
        if (ratio >= minOverlapRatio) {
          addIssue({
            severity: ratio >= 0.3 ? "error" : "warning",
            code: "overlapping-boxes",
            slideIndex: sIdx,
            slideTitle: slide.title,
            elementIds: [a2.el.id, b2.el.id],
            message: `Overlapping elements on Slide ${sIdx + 1}: ${shortLabel(a2.el, elementsMap)} overlaps ${shortLabel(b2.el, elementsMap)} by ${Math.round(ox)}\xD7${Math.round(oy)}px (${Math.round(ratio * 100)}%).`,
            suggestion: "Adjust element x/y coordinates or reduce node/card count so elements have at least 16\u201324px breathing room.",
            metrics: {
              overlapWidthPx: Math.round(ox),
              overlapHeightPx: Math.round(oy),
              overlapPercent: Math.round(ratio * 100)
            }
          });
        }
      }
    }
    if (slide.maxStep > 1) {
      const missingSteps = [];
      for (let step = 1; step <= slide.maxStep; step++) {
        if (!slide.stepCounts.has(step)) {
          missingSteps.push(step);
        }
      }
      if (missingSteps.length > 0) {
        addIssue({
          severity: "info",
          code: "step-gap",
          slideIndex: sIdx,
          slideTitle: slide.title,
          elementIds: [frame.id],
          message: `Slide ${sIdx + 1} has empty build step numbers (${missingSteps.join(", ")}) between 1 and ${slide.maxStep}.`,
          suggestion: "Renumber build steps contiguously (1, 2, 3...) or re-run Automatica.",
          metrics: { maxStep: slide.maxStep }
        });
      }
    }
    if (sIdx > 0 && slide.data.transition === "magic-move") {
      const prevSlide = slides[sIdx - 1];
      const prevMagicIds = /* @__PURE__ */ new Set();
      const prevTexts = /* @__PURE__ */ new Set();
      for (const el of prevSlide.elements) {
        if (getElementDeckData(el).isMasterElement) {
          continue;
        }
        const mId = getElementDeckData(el).magicId;
        if (mId) {
          prevMagicIds.add(mId);
        }
        if (isTextElement(el) && el.text.trim()) {
          prevTexts.add(el.text.trim().toLowerCase());
        }
      }
      let matched = 0;
      for (const el of userElements) {
        const mId = getElementDeckData(el).magicId;
        if (mId && prevMagicIds.has(mId)) {
          matched++;
        } else if (isTextElement(el) && prevTexts.has(el.text.trim().toLowerCase())) {
          matched++;
        }
      }
      if (matched === 0) {
        addIssue({
          severity: "info",
          code: "unmatched-magic-move",
          slideIndex: sIdx,
          slideTitle: slide.title,
          elementIds: [frame.id],
          message: `Slide ${sIdx + 1} uses transition "magic-move" but has no matching magicId or text labels with Slide ${sIdx}.`,
          suggestion: "Assign matching `customData.excalideck.magicId` keys to elements across adjacent slides or switch transition to `spatial-swoop`."
        });
      }
    }
  }
  const errors = issues.filter((i) => i.severity === "error").length;
  const warnings = issues.filter((i) => i.severity === "warning").length;
  const infos = issues.filter((i) => i.severity === "info").length;
  return {
    ok: options.strict ? errors === 0 && warnings === 0 : errors === 0,
    summary: {
      slides: slides.length,
      elements: nonDeleted.length,
      errors,
      warnings,
      infos
    },
    slides: slides.map((s) => ({
      index: s.index,
      id: s.id,
      title: s.title,
      elementCount: s.elements.filter((e) => !getElementDeckData(e).isMasterElement).length,
      maxStep: s.maxStep,
      transition: s.data.transition,
      issueCount: issueCountBySlide.get(s.index) ?? 0
    })),
    issues
  };
};

// excalidraw-app/deck/exportBuilders.ts
init_define_import_meta_env();
var escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
var buildStandaloneHtmlDocument = (title, exportedSlides) => {
  const slidesJson = JSON.stringify(
    exportedSlides.map((s) => ({ title: s.title, notes: s.notes }))
  ).replace(/</g, "\\u003c");
  const slideDom = exportedSlides.map(
    (s, i) => `
    <section class="slide${i === 0 ? " active" : ""}" data-index="${i}" style="background:${escapeHtml(s.bg)}">
      <div class="slide-inner">${s.svg}</div>
    </section>`
  ).join("\n");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} \u2014 Excalideck</title>
  <style>
    * { box-sizing: border-box; }
    html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; background: #101016; color: #f1f2f8; font-family: system-ui, -apple-system, sans-serif; }
    #stage { position: relative; width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; }
    .slide { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; opacity: 0; transform: scale(0.97); pointer-events: none; transition: opacity 0.42s cubic-bezier(.22,1,.36,1), transform 0.48s cubic-bezier(.22,1,.36,1); }
    .slide.active { opacity: 1; transform: scale(1); pointer-events: auto; }
    .slide-inner { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
    #hud { position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 12px; background: rgba(20,20,28,0.88); border: 1px solid rgba(255,255,255,0.14); backdrop-filter: blur(10px); z-index: 20; }
    #hud button { background: transparent; border: none; color: #f1f2f8; padding: 6px 10px; border-radius: 7px; font-weight: 600; font-size: 12.5px; cursor: pointer; }
    #hud button:hover, #hud button.on { background: #6965db; }
    #counter { font-size: 12px; font-weight: 700; min-width: 58px; text-align: center; }
    #progress { position: fixed; bottom: 0; left: 0; height: 3px; background: #6965db; transition: width 0.3s ease; z-index: 25; }
    #notes { position: fixed; right: 18px; bottom: 72px; width: min(380px, 90vw); max-height: 45vh; overflow-y: auto; padding: 14px 16px; border-radius: 12px; background: rgba(20,20,28,0.94); border: 1px solid rgba(255,255,255,0.14); font-size: 14px; line-height: 1.5; white-space: pre-wrap; display: none; z-index: 22; }
    #notes.open { display: block; }
    #grid { position: fixed; inset: 0; background: rgba(12,12,18,0.94); display: none; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 18px; padding: 28px; overflow-y: auto; z-index: 30; }
    #grid.open { display: grid; }
    .grid-card { border-radius: 10px; overflow: hidden; border: 2px solid rgba(255,255,255,0.14); cursor: pointer; background: #1c1d27; display: flex; flex-direction: column; }
    .grid-card.cur { border-color: #6965db; }
    .grid-card .preview { aspect-ratio: 16/9; display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .grid-card .meta { padding: 8px 10px; font-size: 12px; font-weight: 600; }
    #laser { position: fixed; width: 16px; height: 16px; border-radius: 99px; background: #ff3b5c; box-shadow: 0 0 18px 6px rgba(255,59,92,0.8); pointer-events: none; transform: translate(-50%,-50%); display: none; z-index: 40; }
  </style>
</head>
<body>
  <main id="stage">${slideDom}</main>
  <div id="progress"></div>
  <div id="notes"></div>
  <div id="grid"></div>
  <div id="laser"></div>
  <nav id="hud">
    <button id="prevBtn">\u2039 Prev</button>
    <span id="counter">1 / ${exportedSlides.length}</span>
    <button id="nextBtn">Next \u203A</button>
    <button id="gridBtn">\u25CE Grid (G)</button>
    <button id="laserBtn">\u25CF Laser (L)</button>
    <button id="notesBtn">\u270E Notes (N)</button>
    <button id="fsBtn">\u2922</button>
  </nav>
  <script>
    const META = ${slidesJson};
    const slides = Array.from(document.querySelectorAll('.slide'));
    let idx = 0, laserOn = false;
    const counter = document.getElementById('counter');
    const progress = document.getElementById('progress');
    const notesEl = document.getElementById('notes');
    const gridEl = document.getElementById('grid');
    const laserEl = document.getElementById('laser');
    const laserBtn = document.getElementById('laserBtn');

    function show(n) {
      idx = Math.max(0, Math.min(slides.length - 1, n));
      slides.forEach((s, i) => s.classList.toggle('active', i === idx));
      counter.textContent = (idx + 1) + ' / ' + slides.length;
      progress.style.width = (((idx + 1) / slides.length) * 100) + '%';
      notesEl.textContent = META[idx]?.notes || 'No speaker notes on this slide.';
      gridEl.classList.remove('open');
    }

    function openGrid() {
      if (gridEl.classList.contains('open')) { gridEl.classList.remove('open'); return; }
      gridEl.innerHTML = '';
      slides.forEach((s, i) => {
        const card = document.createElement('div');
        card.className = 'grid-card' + (i === idx ? ' cur' : '');
        card.innerHTML = '<div class="preview" style="background:' + s.style.background + '">' + s.querySelector('.slide-inner').innerHTML + '</div><div class="meta">' + (i + 1) + '. ' + (META[i]?.title || 'Slide') + '</div>';
        card.onclick = () => show(i);
        gridEl.appendChild(card);
      });
      gridEl.classList.add('open');
    }

    document.getElementById('prevBtn').onclick = () => show(idx - 1);
    document.getElementById('nextBtn').onclick = () => show(idx + 1);
    document.getElementById('gridBtn').onclick = openGrid;
    document.getElementById('notesBtn').onclick = () => notesEl.classList.toggle('open');
    document.getElementById('fsBtn').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    laserBtn.onclick = () => {
      laserOn = !laserOn;
      laserBtn.classList.toggle('on', laserOn);
      laserEl.style.display = laserOn ? 'block' : 'none';
      document.body.style.cursor = laserOn ? 'none' : '';
    };
    window.addEventListener('mousemove', (e) => {
      if (laserOn) { laserEl.style.left = e.clientX + 'px'; laserEl.style.top = e.clientY + 'px'; }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); show(idx + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'Backspace') { e.preventDefault(); show(idx - 1); }
      else if (e.key.toLowerCase() === 'g') { openGrid(); }
      else if (e.key.toLowerCase() === 'n') { notesEl.classList.toggle('open'); }
      else if (e.key.toLowerCase() === 'l') { laserBtn.click(); }
      else if (e.key.toLowerCase() === 'f') { document.getElementById('fsBtn').click(); }
      else if (e.key === 'Escape') { gridEl.classList.remove('open'); }
    });
    show(0);
  </script>
</body>
</html>`;
};
var buildExcalideckJsonPayload = (elements, settings, options) => {
  const theme = getDeckTheme(settings.themeId);
  return {
    type: "excalidraw",
    version: 2,
    source: options?.source ?? "https://nyfeblade.github.io/excalideck/",
    elements: elements.filter((el) => !el.isDeleted),
    appState: {
      gridSize: 20,
      gridStep: 5,
      gridModeEnabled: false,
      viewBackgroundColor: theme.canvasBg,
      theme: theme.editorTheme,
      ...options?.appState ?? {}
    },
    files: options?.files ?? {},
    excalideck: {
      version: 1,
      settings
    }
  };
};

// excalidraw-app/deck/headlessSvgRenderer.ts
init_define_import_meta_env();
var escapeXml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
var fontFamilyCss = (fontFamily) => {
  switch (fontFamily) {
    case 1:
    case 5:
      return "'Excalifont', 'Virgil', 'Comic Sans MS', 'Segoe Print', cursive";
    case 3:
      return "'Cascadia Code', 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";
    case 8:
      return "'Comic Shanns', ui-monospace, monospace";
    default:
      if (typeof fontFamily === "string" && fontFamily.includes(":")) {
        const name = fontFamily.split(":")[1];
        if (name) {
          return `'${name}', system-ui, sans-serif`;
        }
      }
      return "'Nunito', 'Helvetica Neue', system-ui, -apple-system, sans-serif";
  }
};
var renderSlidePattern = (pattern, idPrefix, isDark2) => {
  if (!pattern || pattern === "none") {
    return { defs: "", rect: "" };
  }
  const color = isDark2 ? "rgba(255,255,255,0.08)" : "rgba(27,27,31,0.08)";
  if (pattern === "dots") {
    return {
      defs: `<pattern id="${idPrefix}-pat" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="${color}"/></pattern>`,
      rect: `<rect width="100%" height="100%" fill="url(#${idPrefix}-pat)"/>`
    };
  }
  if (pattern === "grid") {
    return {
      defs: `<pattern id="${idPrefix}-pat" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M 32 0 L 0 0 0 32" fill="none" stroke="${color}" stroke-width="1"/></pattern>`,
      rect: `<rect width="100%" height="100%" fill="url(#${idPrefix}-pat)"/>`
    };
  }
  return {
    defs: `<pattern id="${idPrefix}-pat" width="100" height="28" patternUnits="userSpaceOnUse"><line x1="0" y1="27" x2="100" y2="27" stroke="${color}" stroke-width="0.8"/></pattern>`,
    rect: `<rect width="100%" height="100%" fill="url(#${idPrefix}-pat)"/>`
  };
};
var renderElementSvg = (el, fx, fy, markerId, hachureId, files) => {
  const x = el.x - fx;
  const y = el.y - fy;
  const w = el.width;
  const h = el.height;
  const opacity = typeof el.opacity === "number" ? el.opacity / 100 : 1;
  const stroke = escapeXml(el.strokeColor || "#1b1b1f");
  const bg = el.backgroundColor && el.backgroundColor !== "transparent" ? escapeXml(el.backgroundColor) : "none";
  const sw = el.strokeWidth ?? 2;
  const dash = el.strokeStyle === "dashed" ? ` stroke-dasharray="10 6"` : el.strokeStyle === "dotted" ? ` stroke-dasharray="3 5"` : "";
  const angleDeg = el.angle ? el.angle * 180 / Math.PI : 0;
  const transform = Math.abs(angleDeg) > 0.01 ? ` transform="rotate(${angleDeg.toFixed(2)} ${(x + w / 2).toFixed(1)} ${(y + h / 2).toFixed(1)})"` : "";
  if (el.type === "rectangle") {
    const rx = el.roundness ? Math.min(24, Math.min(w, h) * 0.16) : 0;
    const fillAttr = bg !== "none" && el.fillStyle === "hachure" ? `fill="${bg}" fill-opacity="0.86"` : `fill="${bg}"`;
    const hachureOverlay = bg !== "none" && el.fillStyle === "hachure" ? `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx.toFixed(1)}" fill="url(#${hachureId})" opacity="0.22"/>` : "";
    return `<g opacity="${opacity.toFixed(3)}"${transform}><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx.toFixed(1)}" ${fillAttr} stroke="${stroke}" stroke-width="${sw}"${dash}/>${hachureOverlay}</g>`;
  }
  if (el.type === "ellipse") {
    const cx = x + w / 2;
    const cy = y + h / 2;
    return `<g opacity="${opacity.toFixed(3)}"${transform}><ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${(w / 2).toFixed(1)}" ry="${(h / 2).toFixed(1)}" fill="${bg}" stroke="${stroke}" stroke-width="${sw}"${dash}/></g>`;
  }
  if (el.type === "diamond") {
    const pts = [
      `${(x + w / 2).toFixed(1)},${y.toFixed(1)}`,
      `${(x + w).toFixed(1)},${(y + h / 2).toFixed(1)}`,
      `${(x + w / 2).toFixed(1)},${(y + h).toFixed(1)}`,
      `${x.toFixed(1)},${(y + h / 2).toFixed(1)}`
    ].join(" ");
    return `<g opacity="${opacity.toFixed(3)}"${transform}><polygon points="${pts}" fill="${bg}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"${dash}/></g>`;
  }
  if (isLinearElement(el) || isFreeDrawElement(el)) {
    const pts = el.points ?? [];
    if (pts.length < 2) {
      return "";
    }
    const d = pts.map(
      (p, idx) => `${idx === 0 ? "M" : "L"}${(x + p[0]).toFixed(1)} ${(y + p[1]).toFixed(1)}`
    ).join(" ");
    const endMarker = isArrowElement(el) && el.endArrowhead !== null ? ` marker-end="url(#${markerId})"` : "";
    const startMarker = isArrowElement(el) && el.startArrowhead ? ` marker-start="url(#${markerId})"` : "";
    return `<g opacity="${opacity.toFixed(3)}"${transform}><path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${dash}${startMarker}${endMarker}/></g>`;
  }
  if (isTextElement(el)) {
    const lines = (el.text || el.originalText || "").replace(/\r\n/g, "\n").split("\n");
    const lh = el.fontSize * (el.lineHeight || 1.25);
    const anchor = el.textAlign === "center" ? "middle" : el.textAlign === "right" ? "end" : "start";
    const tx = el.textAlign === "center" ? x + w / 2 : el.textAlign === "right" ? x + w : x;
    const totalH = lines.length * lh;
    const startY = el.verticalAlign === "middle" ? y + (h - totalH) / 2 + el.fontSize * 0.85 : el.verticalAlign === "bottom" ? y + h - totalH + el.fontSize * 0.85 : y + el.fontSize * 0.88;
    const tspans = lines.map(
      (line3, i) => `<tspan x="${tx.toFixed(1)}" y="${(startY + i * lh).toFixed(1)}">${escapeXml(
        line3 || " "
      )}</tspan>`
    ).join("");
    return `<g opacity="${opacity.toFixed(3)}"${transform}><text font-family="${escapeXml(
      fontFamilyCss(el.fontFamily)
    )}" font-size="${el.fontSize}" fill="${stroke}" text-anchor="${anchor}">${tspans}</text></g>`;
  }
  if (el.type === "image" && el.fileId && files?.[el.fileId]?.dataURL) {
    const href = escapeXml(files[el.fileId].dataURL);
    return `<g opacity="${opacity.toFixed(3)}"${transform}><image href="${href}" x="${x.toFixed(
      1
    )}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(
      1
    )}" preserveAspectRatio="none"/></g>`;
  }
  return "";
};
var renderSlideToHeadlessSvg = (slide, settings, files) => {
  const theme = getDeckTheme(settings.themeId);
  const frame = slide.frame;
  const bg = slide.data.backgroundColor || theme.slideBg;
  const idPrefix = `s${slide.index}-${frame.id.slice(0, 6).replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const markerId = `${idPrefix}-arrow`;
  const hachureId = `${idPrefix}-hachure`;
  const isDark2 = theme.editorTheme === "dark";
  const pat = renderSlidePattern(slide.data.pattern ?? theme.pattern, idPrefix, isDark2);
  const body = slide.elements.map((el) => renderElementSvg(el, frame.x, frame.y, markerId, hachureId, files)).filter(Boolean).join("\n  ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(
    frame.width
  )} ${Math.round(
    frame.height
  )}" width="100%" height="100%" style="max-width:100%;max-height:100%">
  <defs>
    <clipPath id="${idPrefix}-clip"><rect x="0" y="0" width="${Math.round(
    frame.width
  )}" height="${Math.round(frame.height)}"/></clipPath>
    <marker id="${markerId}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 0 1.2 L 9.2 5 L 0 8.8 z" fill="context-stroke" stroke="none"/>
    </marker>
    <pattern id="${hachureId}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
      <line x1="0" y1="0" x2="0" y2="10" stroke="${isDark2 ? "#ffffff" : "#1b1b1f"}" stroke-width="1.2"/>
    </pattern>
    ${pat.defs}
  </defs>
  <g clip-path="url(#${idPrefix}-clip)">
    <rect x="0" y="0" width="${Math.round(frame.width)}" height="${Math.round(
    frame.height
  )}" fill="${escapeXml(bg)}"/>
    ${pat.rect}
    ${body}
  </g>
</svg>`;
};

// excalidraw-app/deck/markdownDeckGenerator.ts
init_define_import_meta_env();
var parseMermaidFlowchart = (raw) => {
  const nodesMap = /* @__PURE__ */ new Map();
  const edges = [];
  const registerNode = (token) => {
    const trimmed = token.trim();
    const diamondMatch = trimmed.match(/^([A-Za-z0-9_-]+)\s*\{(.+)\}$/);
    if (diamondMatch) {
      nodesMap.set(diamondMatch[1], {
        id: diamondMatch[1],
        label: diamondMatch[2].replace(/^["']|["']$/g, ""),
        shape: "diamond"
      });
      return diamondMatch[1];
    }
    const roundMatch = trimmed.match(/^([A-Za-z0-9_-]+)\s*\(\(?(.+?)\)?\)$/);
    if (roundMatch) {
      nodesMap.set(roundMatch[1], {
        id: roundMatch[1],
        label: roundMatch[2].replace(/^["']|["']$/g, ""),
        shape: "ellipse"
      });
      return roundMatch[1];
    }
    const rectMatch = trimmed.match(/^([A-Za-z0-9_-]+)\s*\[(.+)\]$/);
    if (rectMatch) {
      nodesMap.set(rectMatch[1], {
        id: rectMatch[1],
        label: rectMatch[2].replace(/^["']|["']$/g, ""),
        shape: "rect"
      });
      return rectMatch[1];
    }
    const idOnly = trimmed.replace(/[^A-Za-z0-9_-]/g, "") || `n${nodesMap.size}`;
    if (!nodesMap.has(idOnly)) {
      nodesMap.set(idOnly, { id: idOnly, label: trimmed, shape: "rect" });
    }
    return idOnly;
  };
  const lines = raw.split("\n").map((l2) => l2.trim()).filter((l2) => l2 && !l2.startsWith("%%") && !/^(graph|flowchart)\s+/i.test(l2));
  for (const line3 of lines) {
    const edgeRegex = /-->\s*(?:\|([^|]+)\|)?\s*|---\s*(?:\|([^|]+)\|)?\s*/g;
    const parts = [];
    const labels = [];
    let lastIndex = 0;
    let match;
    while ((match = edgeRegex.exec(line3)) !== null) {
      parts.push(line3.slice(lastIndex, match.index).trim());
      labels.push((match[1] || match[2])?.trim());
      lastIndex = match.index + match[0].length;
    }
    parts.push(line3.slice(lastIndex).trim());
    if (parts.length >= 2) {
      for (let i = 0; i < parts.length - 1; i++) {
        if (!parts[i] || !parts[i + 1]) {
          continue;
        }
        const fromId = registerNode(parts[i]);
        const toId = registerNode(parts[i + 1]);
        edges.push({ from: fromId, to: toId, label: labels[i] });
      }
    } else if (parts[0]) {
      registerNode(parts[0]);
    }
  }
  return {
    nodes: [...nodesMap.values()],
    edges
  };
};
var parseMarkdownToSlides = (markdown) => {
  const chunks = markdown.replace(/\r\n/g, "\n").split(/\n---+\n/g).map((c) => c.trim()).filter(Boolean);
  return chunks.map((chunk, idx) => {
    let working = chunk;
    let notes = "";
    let transition;
    working = working.replace(
      /<!--\s*transition:\s*([a-z-]+)\s*-->/gi,
      (_, tr) => {
        transition = tr.toLowerCase();
        return "";
      }
    );
    working = working.replace(
      /<!--\s*notes?:\s*([\s\S]*?)-->/gi,
      (_, noteBody) => {
        notes += (notes ? "\n" : "") + noteBody.trim();
        return "";
      }
    );
    const noteBlockIdx = working.search(/^Note:\s*/im);
    if (noteBlockIdx !== -1) {
      const noteText = working.slice(noteBlockIdx).replace(/^Note:\s*/i, "").trim();
      notes += (notes ? "\n" : "") + noteText;
      working = working.slice(0, noteBlockIdx).trim();
    }
    let codeBlock;
    let mermaidGraph;
    working = working.replace(
      /```(\w*)\n([\s\S]*?)```/g,
      (_, lang, body) => {
        const cleanLang = (lang || "").trim().toLowerCase();
        if (cleanLang === "mermaid") {
          mermaidGraph = parseMermaidFlowchart(body.trim());
        } else {
          codeBlock = { lang: cleanLang || "code", code: body.trimEnd() };
        }
        return "";
      }
    );
    const lines = working.split("\n").map((l2) => l2.trim()).filter(Boolean);
    let title = `Slide ${idx + 1}`;
    let subtitle;
    let quote;
    let quoteAuthor;
    const bullets = [];
    let rightBullets;
    let inRightColumn = false;
    for (const line3 of lines) {
      if (line3 === "|||") {
        inRightColumn = true;
        rightBullets = [];
        continue;
      }
      if (line3.startsWith("# ")) {
        title = line3.slice(2).trim();
      } else if (line3.startsWith("## ")) {
        if (title === `Slide ${idx + 1}`) {
          title = line3.slice(3).trim();
        } else {
          subtitle = line3.slice(3).trim();
        }
      } else if (line3.startsWith("> ")) {
        const q = line3.slice(2).trim();
        if (q.startsWith("\u2014") || q.startsWith("--")) {
          quoteAuthor = q.replace(/^(--|—)\s*/, "");
        } else {
          quote = quote ? `${quote}
${q}` : q;
        }
      } else if (/^[-*+]\s+/.test(line3) || /^\d+\.\s+/.test(line3)) {
        const item = line3.replace(/^([-*+]|\d+\.)\s+/, "").trim();
        if (inRightColumn && rightBullets) {
          rightBullets.push(item);
        } else {
          bullets.push(item);
        }
      } else if (!subtitle && idx === 0 && !bullets.length && !quote) {
        subtitle = line3;
      } else if (inRightColumn && rightBullets) {
        rightBullets.push(line3);
      } else {
        bullets.push(line3);
      }
    }
    const isCover = idx === 0 && bullets.length === 0 && !codeBlock && !mermaidGraph && !quote;
    return {
      title,
      subtitle,
      bullets,
      rightBullets,
      quote,
      quoteAuthor,
      codeBlock,
      mermaidGraph,
      notes,
      transition,
      isCover
    };
  });
};
var deckMeta = (data) => ({
  customData: { excalideck: data }
});
var generateDeckFromMarkdown = (api, markdown, settings, mode = "replace") => {
  const parsed = parseMarkdownToSlides(markdown);
  if (!parsed.length) {
    return 0;
  }
  const theme = getDeckTheme(settings.themeId);
  const dims = SLIDE_DIMENSIONS[settings.aspectRatio];
  const existingElements = mode === "replace" ? [] : [...api.getSceneElements()];
  const existingSlides = mode === "replace" ? [] : resolveSlides(existingElements, settings);
  const startOrder = existingSlides.length;
  const baseOffsetX = existingSlides.length ? Math.max(...existingSlides.map((s) => s.frame.x + s.frame.width)) + 260 : 0;
  const newElements = [];
  parsed.forEach((slide, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const ox = baseOffsetX + col * (dims.width + 260);
    const oy = row * (dims.height + 220);
    const w = dims.width;
    const h = dims.height;
    const frameId = randomId();
    const skeletons = [];
    if (slide.isCover) {
      skeletons.push(
        {
          type: "rectangle",
          x: ox + 110,
          y: oy + 165,
          width: 210,
          height: 40,
          strokeColor: theme.accent,
          backgroundColor: theme.accentSoft,
          fillStyle: "solid",
          roundness: { type: 3 },
          label: {
            text: "EXCALIDECK",
            fontSize: 15,
            fontFamily: FONT_FAMILY["Comic Shanns"],
            strokeColor: theme.accent
          },
          ...deckMeta({ step: 0, entrance: "pop" })
        },
        {
          type: "text",
          x: ox + 110,
          y: oy + 235,
          text: slide.title,
          fontSize: 60,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
          ...deckMeta({ step: 0, entrance: "slide-up", duration: 520 })
        },
        {
          type: "line",
          x: ox + 110,
          y: oy + 340,
          points: [
            [0, 0],
            [360, -3]
          ],
          strokeColor: theme.accent,
          strokeWidth: 4,
          ...deckMeta({ step: 0, entrance: "draw-on", duration: 600, delay: 160 })
        }
      );
      if (slide.subtitle) {
        skeletons.push({
          type: "text",
          x: ox + 110,
          y: oy + 375,
          text: slide.subtitle,
          fontSize: 25,
          fontFamily: FONT_FAMILY.Nunito,
          strokeColor: theme.textMuted,
          ...deckMeta({ step: 0, entrance: "fade", delay: 240 })
        });
      }
    } else if (slide.quote) {
      skeletons.push(
        {
          type: "text",
          x: ox + 115,
          y: oy + 125,
          text: "\u201C",
          fontSize: 120,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.accent,
          opacity: 55
        },
        {
          type: "text",
          x: ox + 185,
          y: oy + 235,
          text: slide.quote,
          fontSize: 40,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary,
          ...deckMeta({ step: 0, entrance: "draw-on", duration: 850 })
        }
      );
      if (slide.quoteAuthor) {
        skeletons.push({
          type: "text",
          x: ox + 185,
          y: oy + 455,
          text: `\u2014 ${slide.quoteAuthor}`,
          fontSize: 22,
          fontFamily: FONT_FAMILY.Nunito,
          strokeColor: theme.textMuted,
          ...deckMeta({ step: 1, entrance: "fade" })
        });
      }
    } else {
      skeletons.push({
        type: "text",
        x: ox + 72,
        y: oy + 52,
        text: slide.title,
        fontSize: 40,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary
      });
      if (slide.subtitle) {
        skeletons.push({
          type: "text",
          x: ox + 72,
          y: oy + 108,
          text: slide.subtitle,
          fontSize: 20,
          fontFamily: FONT_FAMILY.Nunito,
          strokeColor: theme.textMuted
        });
      }
      if (slide.mermaidGraph && slide.mermaidGraph.nodes.length > 0) {
        const { nodes, edges } = slide.mermaidGraph;
        const count = nodes.length;
        const cols = Math.min(count, 4);
        const rows = Math.ceil(count / cols);
        const nodeW = Math.min(240, Math.floor((w - 180) / cols) - 55);
        const nodeH = Math.min(125, Math.floor((h - 240) / rows) - 45);
        const gapX = Math.floor((w - 160 - cols * nodeW) / Math.max(1, cols - 1));
        const gapY = rows > 1 ? 70 : 0;
        const startY = rows === 1 ? oy + 275 : oy + 185;
        const palette = [
          { stroke: theme.accent, bg: theme.accentSoft },
          { stroke: theme.secondary, bg: theme.secondarySoft },
          { stroke: theme.highlight, bg: theme.highlightSoft }
        ];
        const idLookup = /* @__PURE__ */ new Map();
        const posLookup = /* @__PURE__ */ new Map();
        nodes.forEach((node, nIdx) => {
          const r = Math.floor(nIdx / cols);
          const c = nIdx % cols;
          const nx = cols === 1 ? ox + (w - nodeW) / 2 : ox + 80 + c * (nodeW + Math.max(40, gapX));
          const ny = startY + r * (nodeH + gapY);
          const exId = `mmd-${frameId.slice(0, 6)}-${nIdx}`;
          idLookup.set(node.id, exId);
          posLookup.set(node.id, { x: nx, y: ny });
          const colTheme = palette[nIdx % palette.length];
          skeletons.push({
            id: exId,
            type: node.shape === "diamond" ? "diamond" : node.shape === "ellipse" ? "ellipse" : "rectangle",
            x: nx,
            y: ny,
            width: nodeW,
            height: nodeH,
            strokeColor: colTheme.stroke,
            backgroundColor: colTheme.bg,
            fillStyle: "hachure",
            roundness: node.shape === "rect" ? { type: 3 } : null,
            strokeWidth: 2.5,
            label: {
              text: node.label,
              fontSize: 20,
              fontFamily: FONT_FAMILY.Excalifont,
              strokeColor: theme.textPrimary
            },
            ...deckMeta({
              step: Math.min(nIdx, 4),
              entrance: "draw-on",
              duration: 560,
              magicId: `mmd-${node.id}`
            })
          });
        });
        edges.forEach((edge, eIdx) => {
          const fromId = idLookup.get(edge.from);
          const toId = idLookup.get(edge.to);
          const pFrom = posLookup.get(edge.from);
          const pTo = posLookup.get(edge.to);
          if (!fromId || !toId || !pFrom || !pTo) {
            return;
          }
          skeletons.push({
            type: "arrow",
            x: pFrom.x + nodeW / 2,
            y: pFrom.y + nodeH / 2,
            points: [
              [0, 0],
              [pTo.x - pFrom.x, pTo.y - pFrom.y]
            ],
            strokeColor: theme.accent,
            strokeWidth: 2.5,
            start: { id: fromId },
            end: { id: toId },
            ...edge.label ? {
              label: {
                text: edge.label,
                fontSize: 15,
                fontFamily: FONT_FAMILY["Comic Shanns"],
                strokeColor: theme.accent
              }
            } : {},
            ...deckMeta({
              step: Math.min(eIdx + 1, 4),
              entrance: "draw-on",
              duration: 600
            })
          });
        });
      } else if (slide.codeBlock) {
        const hasBullets = slide.bullets.length > 0;
        skeletons.push({
          type: "rectangle",
          x: ox + 72,
          y: oy + 155,
          width: hasBullets ? 650 : w - 144,
          height: 455,
          strokeColor: theme.cardStroke,
          backgroundColor: theme.cardBg,
          fillStyle: "solid",
          roundness: { type: 3 },
          strokeWidth: 2,
          label: {
            text: slide.codeBlock.code,
            fontSize: 18,
            fontFamily: FONT_FAMILY.Cascadia,
            textAlign: "left",
            strokeColor: theme.textPrimary
          },
          ...deckMeta({ step: 0, entrance: "fade", duration: 480 })
        });
        slide.bullets.forEach((b2, bIdx) => {
          skeletons.push({
            type: "rectangle",
            x: ox + 760,
            y: oy + 165 + bIdx * 115,
            width: 445,
            height: 92,
            strokeColor: bIdx % 2 === 0 ? theme.accent : theme.secondary,
            backgroundColor: bIdx % 2 === 0 ? theme.accentSoft : theme.secondarySoft,
            fillStyle: "solid",
            roundness: { type: 3 },
            label: {
              text: b2,
              fontSize: 18,
              fontFamily: FONT_FAMILY.Nunito,
              strokeColor: theme.textPrimary
            },
            ...deckMeta({ step: bIdx + 1, entrance: "slide-left", duration: 460 })
          });
        });
      } else if (slide.rightBullets && slide.rightBullets.length > 0) {
        const leftText = slide.bullets.map((b2) => `\u2022  ${b2}`).join("\n\n");
        const rightText = slide.rightBullets.map((b2) => `\u2022  ${b2}`).join("\n\n");
        skeletons.push(
          {
            type: "rectangle",
            x: ox + 72,
            y: oy + 160,
            width: 535,
            height: 450,
            strokeColor: theme.accent,
            backgroundColor: theme.accentSoft,
            fillStyle: "solid",
            roundness: { type: 3 },
            label: {
              text: leftText,
              fontSize: 22,
              fontFamily: FONT_FAMILY.Nunito,
              textAlign: "left",
              strokeColor: theme.textPrimary
            },
            ...deckMeta({ step: 0, entrance: "slide-right", duration: 460 })
          },
          {
            type: "rectangle",
            x: ox + 665,
            y: oy + 160,
            width: 535,
            height: 450,
            strokeColor: theme.secondary,
            backgroundColor: theme.secondarySoft,
            fillStyle: "solid",
            roundness: { type: 3 },
            label: {
              text: rightText,
              fontSize: 22,
              fontFamily: FONT_FAMILY.Nunito,
              textAlign: "left",
              strokeColor: theme.textPrimary
            },
            ...deckMeta({ step: 1, entrance: "slide-left", duration: 460 })
          }
        );
      } else {
        const palette = [
          { stroke: theme.accent, bg: theme.accentSoft },
          { stroke: theme.secondary, bg: theme.secondarySoft },
          { stroke: theme.highlight, bg: theme.highlightSoft }
        ];
        const cardH = Math.min(110, Math.floor(460 / Math.max(1, slide.bullets.length)) - 16);
        slide.bullets.forEach((bullet, bIdx) => {
          const p = palette[bIdx % palette.length];
          skeletons.push({
            type: "rectangle",
            x: ox + 75,
            y: oy + 162 + bIdx * (cardH + 18),
            width: w - 150,
            height: cardH,
            strokeColor: p.stroke,
            backgroundColor: p.bg,
            fillStyle: "solid",
            roundness: { type: 3 },
            strokeWidth: 2,
            label: {
              text: `${String(bIdx + 1).padStart(2, "0")}   ${bullet}`,
              fontSize: 22,
              fontFamily: FONT_FAMILY.Nunito,
              textAlign: "left",
              strokeColor: theme.textPrimary
            },
            ...deckMeta({
              step: bIdx + 1,
              entrance: "slide-up",
              duration: 460
            })
          });
        });
      }
    }
    const frame = newFrameElement({
      x: ox,
      y: oy,
      width: w,
      height: h,
      name: slide.title,
      customData: {
        excalideck: {
          ...DEFAULT_SLIDE_DATA,
          isSlide: true,
          order: startOrder + idx,
          transition: slide.transition ?? settings.defaultTransition,
          transitionDuration: settings.defaultDuration,
          backgroundColor: theme.slideBg,
          pattern: theme.pattern,
          notes: slide.notes
        }
      }
    });
    frame.id = frameId;
    const convertedChildren = skeletons.length ? convertToExcalidrawElements(skeletons, { regenerateIds: false }).map(
      (el) => ({ ...el, frameId })
    ) : [];
    newElements.push(...convertedChildren, frame);
  });
  const combined = [...existingElements, ...newElements];
  api.updateScene({
    elements: syncInvalidIndices(combined),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY
  });
  applyThemeAndMasterToDeck(api, settings, {
    updateSlideSurfaces: false,
    syncMasterOverlays: true
  });
  return parsed.length;
};

// excalidraw-app/deck/prKeynoteGenerator.ts
init_define_import_meta_env();
var deckMeta2 = (data) => ({
  customData: { excalideck: data }
});
var truncate = (text, max) => {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, Math.max(1, max - 1))}\u2026`;
};
var shortFileName = (path2) => {
  const parts = path2.split("/").filter(Boolean);
  if (parts.length <= 2) {
    return path2;
  }
  return `${parts[parts.length - 2]}/${parts[parts.length - 1]}`;
};
var parseGitHubTarget = (input) => {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }
  const shorthandPr = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)#(\d+)$/);
  if (shorthandPr) {
    return {
      kind: "pr",
      owner: shorthandPr[1],
      repo: shorthandPr[2],
      pullNumber: parseInt(shorthandPr[3], 10)
    };
  }
  const prUrl = trimmed.match(
    /github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/pull\/(\d+)/i
  );
  if (prUrl) {
    return {
      kind: "pr",
      owner: prUrl[1],
      repo: prUrl[2].replace(/\.git$/, ""),
      pullNumber: parseInt(prUrl[3], 10)
    };
  }
  const repoUrl = trimmed.match(
    /github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)(?:\/tree\/([^/?#]+))?/i
  );
  if (repoUrl) {
    return {
      kind: "repo",
      owner: repoUrl[1],
      repo: repoUrl[2].replace(/\.git$/, ""),
      branch: repoUrl[3]
    };
  }
  const shorthandRepo = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (shorthandRepo) {
    return {
      kind: "repo",
      owner: shorthandRepo[1],
      repo: shorthandRepo[2]
    };
  }
  return null;
};
var analyzePatchMetadata = (patch) => {
  if (!patch) {
    return { symbols: [], imports: [], snippetLines: [] };
  }
  const symbols = /* @__PURE__ */ new Set();
  const imports = /* @__PURE__ */ new Set();
  const addedOrRemoved = [];
  for (const line3 of patch.replace(/\r\n/g, "\n").split("\n")) {
    const hunkMatch = line3.match(/^@@[^@]+@@\s*(.+)$/);
    if (hunkMatch) {
      const ctx = hunkMatch[1].trim();
      const fnMatch = ctx.match(
        /(?:export\s+)?(?:async\s+)?(?:function|class|interface|type|const|def|func|fn|struct)\s+([A-Za-z_][A-Za-z0-9_]*)/
      );
      if (fnMatch) {
        symbols.add(fnMatch[1]);
      }
      continue;
    }
    if (line3.startsWith("+") && !line3.startsWith("+++")) {
      const body = line3.slice(1);
      const decl = body.match(
        /^\s*(?:export\s+)?(?:async\s+)?(?:function|class|interface|type|const|let|def|func|fn|struct)\s+([A-Za-z_][A-Za-z0-9_]*)/
      );
      if (decl && decl[1].length > 2) {
        symbols.add(decl[1]);
      }
      const imp = body.match(/(?:from\s+["']([^"']+)["']|require\(["']([^"']+)["']\))/);
      if (imp) {
        imports.add(imp[1] || imp[2]);
      }
      if (body.trim() && addedOrRemoved.length < 14) {
        addedOrRemoved.push(`+ ${truncate(body.trimEnd(), 54)}`);
      }
    } else if (line3.startsWith("-") && !line3.startsWith("---")) {
      const body = line3.slice(1);
      if (body.trim() && addedOrRemoved.length < 14) {
        addedOrRemoved.push(`- ${truncate(body.trimEnd(), 54)}`);
      }
    }
  }
  return {
    symbols: [...symbols].slice(0, 6),
    imports: [...imports].slice(0, 8),
    snippetLines: addedOrRemoved.slice(0, 11)
  };
};
var parseUnifiedDiff = (diffText, meta) => {
  const normalized = diffText.replace(/\r\n/g, "\n").trim();
  const files = [];
  const sections = normalized.split(/^diff --git /m).filter((s) => s.trim());
  if (sections.length > 0 && normalized.includes("diff --git ")) {
    for (const sec of sections) {
      const lines = sec.split("\n");
      const header = lines[0] ?? "";
      const pathMatch = header.match(/a\/(.+?)\s+b\/(.+)$/);
      const path2 = (pathMatch?.[2] || pathMatch?.[1] || "unknown").trim();
      let status = "modified";
      if (sec.includes("\nnew file mode ")) {
        status = "added";
      } else if (sec.includes("\ndeleted file mode ")) {
        status = "removed";
      } else if (sec.includes("\nrename to ")) {
        status = "renamed";
      }
      let additions = 0;
      let deletions = 0;
      const patchLines = [];
      let inHunk = false;
      for (const line3 of lines.slice(1)) {
        if (line3.startsWith("@@ ")) {
          inHunk = true;
          patchLines.push(line3);
          continue;
        }
        if (inHunk) {
          patchLines.push(line3);
          if (line3.startsWith("+") && !line3.startsWith("+++")) {
            additions++;
          } else if (line3.startsWith("-") && !line3.startsWith("---")) {
            deletions++;
          }
        }
      }
      const patch = patchLines.join("\n");
      const analyzed = analyzePatchMetadata(patch);
      files.push({
        path: path2,
        status,
        additions,
        deletions,
        patch,
        symbols: analyzed.symbols,
        imports: analyzed.imports
      });
    }
  } else {
    for (const line3 of normalized.split("\n")) {
      const statMatch = line3.match(/^\s*([^\s|]+)\s*\|\s*(\d+)\s*([+-]*)/);
      if (statMatch) {
        const path2 = statMatch[1].trim();
        const total = parseInt(statMatch[2], 10);
        const marks = statMatch[3] || "";
        const plus = (marks.match(/\+/g) || []).length;
        const minus = (marks.match(/-/g) || []).length;
        const ratio = plus + minus > 0 ? plus / (plus + minus) : 0.7;
        const additions = Math.round(total * ratio);
        const deletions = Math.max(0, total - additions);
        files.push({
          path: path2,
          status: deletions === 0 ? "added" : additions === 0 ? "removed" : "modified",
          additions,
          deletions
        });
      }
    }
  }
  return {
    kind: meta?.kind ?? "diff",
    title: meta?.title ?? `PR Walkthrough (${files.length} files)`,
    subtitle: meta?.subtitle ?? "Spatial architecture flight generated from unified git diff",
    repoName: meta?.repoName,
    pullNumber: meta?.pullNumber,
    author: meta?.author,
    baseBranch: meta?.baseBranch ?? "main",
    headBranch: meta?.headBranch,
    url: meta?.url,
    files
  };
};
var fetchGitHubPRData = async (owner, repo, pullNumber, token) => {
  const headers = {
    Accept: "application/vnd.github+json"
  };
  if (token?.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }
  const [prRes, filesRes] = await Promise.all([
    fetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${pullNumber}`, {
      headers
    }),
    fetch(
      `https://api.github.com/repos/${owner}/${repo}/pulls/${pullNumber}/files?per_page=100`,
      { headers }
    )
  ]);
  if (!prRes.ok) {
    throw new Error(
      `GitHub PR fetch failed (${prRes.status}): check repo visibility or supply a GitHub token.`
    );
  }
  if (!filesRes.ok) {
    throw new Error(`GitHub PR files fetch failed (${filesRes.status}).`);
  }
  const pr = await prRes.json();
  const rawFiles = await filesRes.json();
  const files = rawFiles.map((f) => {
    const patch = typeof f.patch === "string" ? f.patch : void 0;
    const analyzed = analyzePatchMetadata(patch);
    const status = f.status === "added" || f.status === "removed" || f.status === "renamed" ? f.status : "modified";
    return {
      path: String(f.filename || ""),
      status,
      additions: Number(f.additions || 0),
      deletions: Number(f.deletions || 0),
      patch,
      symbols: analyzed.symbols,
      imports: analyzed.imports
    };
  });
  return {
    kind: "pr",
    title: String(pr.title || `PR #${pullNumber}`),
    subtitle: `${owner}/${repo} \xB7 ${pr.base?.ref || "main"} \u2190 ${pr.head?.ref || "feature"} \xB7 by @${pr.user?.login || "author"}`,
    repoName: `${owner}/${repo}`,
    pullNumber,
    author: pr.user?.login,
    baseBranch: pr.base?.ref,
    headBranch: pr.head?.ref,
    url: pr.html_url || `https://github.com/${owner}/${repo}/pull/${pullNumber}`,
    files
  };
};
var fetchGitHubRepoData = async (owner, repo, branch, token) => {
  const headers = {
    Accept: "application/vnd.github+json"
  };
  if (token?.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }
  const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
    headers
  });
  if (!repoRes.ok) {
    throw new Error(`GitHub repo fetch failed (${repoRes.status}).`);
  }
  const repoInfo = await repoRes.json();
  const targetBranch = branch || repoInfo.default_branch || "main";
  const treeRes = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(
      targetBranch
    )}?recursive=1`,
    { headers }
  );
  if (!treeRes.ok) {
    throw new Error(`GitHub tree fetch failed (${treeRes.status}).`);
  }
  const treeJson = await treeRes.json();
  const blobs = (treeJson.tree || []).filter(
    (entry) => entry.type === "blob" && /\.(ts|tsx|js|jsx|mjs|py|rs|go|swift|java|kt|rb|c|cpp|h|sql|yml|yaml|json|md)$/i.test(
      entry.path
    ) && !/(node_modules|dist|build|lock\.json|pnpm-lock|yarn\.lock)/i.test(
      entry.path
    )
  );
  const selected = blobs.slice(0, 24).map((entry) => ({
    path: String(entry.path),
    status: "modified",
    additions: Math.max(10, Math.round((entry.size || 600) / 36)),
    deletions: 0
  }));
  return {
    kind: "repo",
    title: `${owner}/${repo} \u2014 Architecture Tour`,
    subtitle: repoInfo.description || `Spatial codebase map (${targetBranch} \xB7 ${blobs.length} source files)`,
    repoName: `${owner}/${repo}`,
    author: owner,
    baseBranch: targetBranch,
    url: repoInfo.html_url || `https://github.com/${owner}/${repo}`,
    files: selected
  };
};
var classifyModule = (filePath) => {
  const lower = filePath.toLowerCase();
  const parts = filePath.split("/").filter(Boolean);
  if (/(^|\/)(__tests__|tests?|spec)(\/|$)|\.(test|spec)\./.test(lower)) {
    return { key: "tests", label: "Tests & Verification" };
  }
  if (/(^|\/)(components|ui|views|pages|screens|styles|css)(\/|$)/.test(lower)) {
    return { key: "ui", label: "UI & Stage Surface" };
  }
  if (/(^|\/)(api|server|routes|controllers|handlers|endpoints|graphql|rpc)(\/|$)/.test(lower)) {
    return { key: "api", label: "API & Edge Layer" };
  }
  if (/(^|\/)(data|db|storage|store|models|schema|migrations|cache)(\/|$)/.test(lower)) {
    return { key: "data", label: "Data & Persistence" };
  }
  if (/(^|\/)(macos|ios|android|native|desktop|electron|swift)(\/|$)/.test(lower)) {
    return { key: "native", label: "Native Runtime" };
  }
  if (/(^|\/)(cli|scripts|bin|tools|workflows|\.github)(\/|$)/.test(lower)) {
    return { key: "tooling", label: "CLI & Automation" };
  }
  if (/(^|\/)(engine|core|deck|packages|lib|src|services|workers|runtime)(\/|$)/.test(lower)) {
    if (parts.length >= 2 && !["src", "lib", "packages"].includes(parts[0])) {
      const sub2 = parts[1];
      if (sub2 && !sub2.includes(".")) {
        const pretty = sub2.charAt(0).toUpperCase() + sub2.slice(1);
        return { key: `mod-${sub2.toLowerCase()}`, label: `${pretty} Engine` };
      }
    }
    return { key: "core", label: "Core Engine" };
  }
  if (parts.length >= 2) {
    const dir = parts[0];
    const pretty = dir.charAt(0).toUpperCase() + dir.slice(1);
    return { key: `dir-${dir.toLowerCase()}`, label: pretty };
  }
  return { key: "config", label: "Config & Docs" };
};
var clusterFilesIntoModules = (files) => {
  const map = /* @__PURE__ */ new Map();
  for (const file of files) {
    const { key, label } = classifyModule(file.path);
    const existing = map.get(key);
    const fileSymbols = file.symbols ?? analyzePatchMetadata(file.patch).symbols;
    if (existing) {
      existing.files.push(file);
      existing.additions += file.additions;
      existing.deletions += file.deletions;
      if (file.status === "added") {
        existing.addedCount++;
      } else if (file.status === "removed") {
        existing.removedCount++;
      } else {
        existing.modifiedCount++;
      }
      for (const s of fileSymbols) {
        if (!existing.symbols.includes(s)) {
          existing.symbols.push(s);
        }
      }
    } else {
      map.set(key, {
        key,
        label,
        files: [file],
        additions: file.additions,
        deletions: file.deletions,
        addedCount: file.status === "added" ? 1 : 0,
        modifiedCount: file.status === "modified" || file.status === "renamed" ? 1 : 0,
        removedCount: file.status === "removed" ? 1 : 0,
        symbols: [...fileSymbols],
        hasNewFiles: file.status === "added",
        isAllRemoved: file.status === "removed",
        isAllAdded: file.status === "added"
      });
    }
  }
  const clusters = [...map.values()].map((c) => {
    c.files.sort((a2, b2) => b2.additions + b2.deletions - (a2.additions + a2.deletions));
    c.hasNewFiles = c.addedCount > 0;
    c.isAllRemoved = c.removedCount === c.files.length;
    c.isAllAdded = c.addedCount === c.files.length;
    c.symbols = c.symbols.slice(0, 6);
    return c;
  });
  const layerRank = (k) => {
    if (k === "ui") {
      return 0;
    }
    if (k === "api") {
      return 1;
    }
    if (k === "core" || k.startsWith("mod-")) {
      return 2;
    }
    if (k === "data") {
      return 3;
    }
    if (k === "native") {
      return 4;
    }
    if (k === "tooling") {
      return 5;
    }
    if (k === "tests") {
      return 6;
    }
    return 7;
  };
  clusters.sort((a2, b2) => {
    const ra = layerRank(a2.key);
    const rb = layerRank(b2.key);
    if (ra !== rb) {
      return ra - rb;
    }
    return b2.additions + b2.deletions - (a2.additions + a2.deletions);
  });
  if (clusters.length > 5) {
    const kept = clusters.slice(0, 4);
    const overflow = clusters.slice(4);
    const mergedFiles = overflow.flatMap((c) => c.files);
    kept.push({
      key: "other",
      label: "Supporting Modules",
      files: mergedFiles,
      additions: mergedFiles.reduce((s, f) => s + f.additions, 0),
      deletions: mergedFiles.reduce((s, f) => s + f.deletions, 0),
      addedCount: mergedFiles.filter((f) => f.status === "added").length,
      modifiedCount: mergedFiles.filter(
        (f) => f.status === "modified" || f.status === "renamed"
      ).length,
      removedCount: mergedFiles.filter((f) => f.status === "removed").length,
      symbols: overflow.flatMap((c) => c.symbols).slice(0, 6),
      hasNewFiles: mergedFiles.some((f) => f.status === "added"),
      isAllRemoved: mergedFiles.every((f) => f.status === "removed"),
      isAllAdded: mergedFiles.every((f) => f.status === "added")
    });
    return kept;
  }
  return clusters;
};
var inferModuleEdges = (modules) => {
  const edges = [];
  const seen = /* @__PURE__ */ new Set();
  for (let i = 0; i < modules.length; i++) {
    const mod = modules[i];
    const allImports = mod.files.flatMap(
      (f) => f.imports ?? analyzePatchMetadata(f.patch).imports
    );
    for (const imp of allImports) {
      const impLower = imp.toLowerCase();
      for (let j = 0; j < modules.length; j++) {
        if (i === j) {
          continue;
        }
        const target = modules[j];
        const matchesTarget = impLower.includes(target.key.replace(/^mod-|^dir-/, "")) || target.files.some((tf) => {
          const base = tf.path.split("/").pop()?.replace(/\.[^.]+$/, "").toLowerCase();
          return base && base.length > 2 && impLower.includes(base);
        });
        if (matchesTarget) {
          const edgeKey = `${i}->${j}`;
          if (!seen.has(edgeKey)) {
            seen.add(edgeKey);
            edges.push({ from: i, to: j, label: "imports" });
          }
        }
      }
    }
  }
  if (edges.length === 0 && modules.length > 1) {
    for (let i = 0; i < modules.length - 1; i++) {
      edges.push({
        from: i,
        to: i + 1,
        label: i === 0 ? "flow" : "calls"
      });
    }
  }
  return edges.slice(0, 6);
};
var generatePRSpatialKeynote = (api, input, settings, mode = "replace") => {
  const files = input.files.filter((f) => f.path.trim());
  if (!files.length) {
    throw new Error("No changed files found in PR or diff input.");
  }
  const theme = getDeckTheme(settings.themeId);
  const dims = SLIDE_DIMENSIONS[settings.aspectRatio];
  const w = dims.width;
  const h = dims.height;
  const modules = clusterFilesIntoModules(files);
  const edges = inferModuleEdges(modules);
  const totalAdd = files.reduce((s, f) => s + f.additions, 0);
  const totalDel = files.reduce((s, f) => s + f.deletions, 0);
  const existingElements = mode === "replace" ? [] : [...api.getSceneElements()];
  const baseX = mode === "replace" ? 0 : 4800;
  const mapFrameId = randomId();
  const moduleFrameIds = modules.map(() => randomId());
  const beforeFrameId = randomId();
  const afterFrameId = randomId();
  const summaryFrameId = randomId();
  const newElements = [];
  let slideOrder = 0;
  const pushSlide = (opts) => {
    const frame = newFrameElement({
      x: opts.x,
      y: opts.y,
      width: w,
      height: h,
      name: opts.title,
      customData: {
        excalideck: {
          ...DEFAULT_SLIDE_DATA,
          isSlide: true,
          order: slideOrder++,
          transition: opts.transition,
          transitionDuration: opts.transitionDuration,
          flightArc: opts.flightArc,
          easing: opts.easing,
          backgroundColor: theme.slideBg,
          pattern: theme.pattern,
          notes: opts.notes
        }
      }
    });
    frame.id = opts.frameId;
    const converted = opts.skeletons.length ? convertToExcalidrawElements(opts.skeletons, { regenerateIds: false }).map(
      (el) => ({ ...el, frameId: opts.frameId })
    ) : [];
    newElements.push(...converted, frame);
  };
  const moduleColors = [
    { stroke: theme.accent, bg: theme.accentSoft },
    { stroke: theme.secondary, bg: theme.secondarySoft },
    { stroke: theme.highlight, bg: theme.highlightSoft },
    { stroke: "#2b8a3e", bg: theme.editorTheme === "dark" ? "#1b3b24" : "#d3f9d8" },
    { stroke: "#ae3ec9", bg: theme.editorTheme === "dark" ? "#341e3c" : "#f3d9fa" }
  ];
  {
    const ox = baseX;
    const oy = 0;
    const skeletons = [];
    const prBadgeText = input.pullNumber ? `PR #${input.pullNumber} \xB7 +${totalAdd} / -${totalDel} \xB7 ${files.length} FILES` : input.kind === "repo" ? `CODEBASE MAP \xB7 ${files.length} KEY FILES` : `PR DIFF FLIGHT \xB7 +${totalAdd} / -${totalDel} \xB7 ${files.length} FILES`;
    skeletons.push(
      {
        type: "rectangle",
        x: ox + 64,
        y: oy + 44,
        width: 340,
        height: 36,
        strokeColor: theme.accent,
        backgroundColor: theme.accentSoft,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2,
        label: {
          text: truncate(prBadgeText, 38),
          fontSize: 14,
          fontFamily: FONT_FAMILY["Comic Shanns"],
          strokeColor: theme.accent
        },
        ...deckMeta2({ step: 0, entrance: "pop", duration: 360 })
      },
      {
        type: "text",
        x: ox + 64,
        y: oy + 96,
        text: truncate(input.title, 54),
        fontSize: 40,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
        ...deckMeta2({ step: 0, entrance: "slide-up", duration: 480 })
      },
      {
        type: "text",
        x: ox + 64,
        y: oy + 154,
        text: truncate(
          input.subtitle || `Click any module to Zoom-Dive inside \xB7 Press \u2192 to fly through ${modules.length} subsystems`,
          92
        ),
        fontSize: 18,
        fontFamily: FONT_FAMILY.Nunito,
        strokeColor: theme.textMuted,
        ...deckMeta2({ step: 0, entrance: "fade", delay: 140 })
      }
    );
    const count = modules.length;
    const topRowCount = count <= 3 ? count : Math.ceil(count / 2);
    const botRowCount = count - topRowCount;
    const nodeW = topRowCount >= 3 ? 320 : 380;
    const nodeH = botRowCount > 0 ? 175 : 230;
    const nodeIds = [];
    const nodePositions = [];
    modules.forEach((mod, idx) => {
      const isBottom = idx >= topRowCount;
      const rowCount = isBottom ? botRowCount : topRowCount;
      const colIdx = isBottom ? idx - topRowCount : idx;
      const gapX = 48;
      const totalRowW = rowCount * nodeW + (rowCount - 1) * gapX;
      const nx = ox + Math.round((w - totalRowW) / 2) + colIdx * (nodeW + gapX);
      const ny = botRowCount > 0 ? isBottom ? oy + 455 : oy + 225 : oy + 255;
      const elId = `pr-map-${mod.key}-${idx}`;
      nodeIds.push(elId);
      nodePositions.push({ x: nx, y: ny, w: nodeW, h: nodeH });
      const pal = moduleColors[idx % moduleColors.length];
      const deltaStr = `+${mod.additions} / -${mod.deletions}`;
      const topFiles = mod.files.slice(0, 2).map((f) => `\u2022 ${truncate(shortFileName(f.path), 24)}`).join("\n");
      const cardText = `${truncate(mod.label, 24)}
${mod.files.length} file${mod.files.length === 1 ? "" : "s"}  (${deltaStr})
${topFiles}`;
      skeletons.push({
        id: elId,
        type: "rectangle",
        x: nx,
        y: ny,
        width: nodeW,
        height: nodeH,
        strokeColor: pal.stroke,
        backgroundColor: pal.bg,
        fillStyle: "hachure",
        roundness: { type: 3 },
        strokeWidth: 2.5,
        label: {
          text: cardText,
          fontSize: 17,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary
        },
        ...deckMeta2({
          step: idx === 0 ? 0 : 1,
          entrance: "pop",
          duration: 420,
          delay: idx * 70,
          zoomTargetSlideId: moduleFrameIds[idx]
        })
      });
    });
    edges.forEach((edge, eIdx) => {
      const a2 = nodePositions[edge.from];
      const b2 = nodePositions[edge.to];
      const fromId = nodeIds[edge.from];
      const toId = nodeIds[edge.to];
      if (!a2 || !b2 || !fromId || !toId) {
        return;
      }
      const ax = a2.x + a2.w / 2;
      const ay = a2.y + a2.h / 2;
      const bx = b2.x + b2.w / 2;
      const by = b2.y + b2.h / 2;
      skeletons.push({
        type: "arrow",
        x: ax,
        y: ay,
        points: [
          [0, 0],
          [bx - ax, by - ay]
        ],
        strokeColor: theme.accent,
        strokeWidth: 2.5,
        start: { id: fromId },
        end: { id: toId },
        label: {
          text: edge.label,
          fontSize: 14,
          fontFamily: FONT_FAMILY["Comic Shanns"],
          strokeColor: theme.accent
        },
        ...deckMeta2({
          step: 2,
          entrance: "draw-on",
          duration: 620,
          delay: eIdx * 120
        })
      });
    });
    pushSlide({
      frameId: mapFrameId,
      x: ox,
      y: oy,
      title: `System Map \u2014 ${truncate(input.title, 36)}`,
      transition: "spatial-swoop",
      transitionDuration: 720,
      flightArc: 0.32,
      easing: "expo-out",
      notes: [
        `System overview for "${input.title}" (${files.length} files, +${totalAdd} / -${totalDel}).`,
        `Modules touched: ${modules.map((m) => `${m.label} (${m.files.length})`).join(", ")}.`,
        `Tip: Click any module card mid-talk to Zoom-Dive straight inside it, or hit Space to fly through sequentially.`
      ].join("\n"),
      skeletons
    });
  }
  modules.forEach((mod, mIdx) => {
    const ox = baseX + mIdx * (w + 260) - Math.round((modules.length - 1) * (w + 260) / 2);
    const oy = h + 320;
    const pal = moduleColors[mIdx % moduleColors.length];
    const skeletons = [];
    skeletons.push(
      {
        type: "rectangle",
        x: ox + 64,
        y: oy + 42,
        width: 250,
        height: 34,
        strokeColor: pal.stroke,
        backgroundColor: pal.bg,
        fillStyle: "solid",
        roundness: { type: 3 },
        label: {
          text: `MODULE ${mIdx + 1}/${modules.length} \xB7 +${mod.additions} / -${mod.deletions}`,
          fontSize: 14,
          fontFamily: FONT_FAMILY["Comic Shanns"],
          strokeColor: pal.stroke
        },
        ...deckMeta2({ step: 0, entrance: "pop", duration: 320 })
      },
      {
        type: "text",
        x: ox + 64,
        y: oy + 90,
        text: `Dive: ${truncate(mod.label, 38)}`,
        fontSize: 38,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
        ...deckMeta2({ step: 0, entrance: "slide-up", duration: 420 })
      }
    );
    if (mod.symbols.length > 0) {
      skeletons.push({
        type: "text",
        x: ox + 64,
        y: oy + 144,
        text: `Key symbols: ${truncate(mod.symbols.join(" \xB7 "), 84)}`,
        fontSize: 16,
        fontFamily: FONT_FAMILY.Cascadia,
        strokeColor: theme.textMuted,
        ...deckMeta2({ step: 0, entrance: "fade", delay: 120 })
      });
    }
    const shownFiles = mod.files.slice(0, 4);
    const fileCardW = 510;
    const fileCardH = 98;
    const fileCardGap = 18;
    const fileStartY = oy + 190;
    let primaryFileId = null;
    shownFiles.forEach((f, fIdx) => {
      const fy = fileStartY + fIdx * (fileCardH + fileCardGap);
      const statusBadge = f.status === "added" ? "NEW" : f.status === "removed" ? "DEL" : f.status === "renamed" ? "REN" : "MOD";
      const fStroke = f.status === "added" ? "#2b8a3e" : f.status === "removed" ? "#c92a2a" : pal.stroke;
      const fBg = f.status === "added" ? theme.editorTheme === "dark" ? "#183622" : "#ebfbee" : f.status === "removed" ? theme.editorTheme === "dark" ? "#3c1a1e" : "#fff0f0" : theme.cardBg;
      const fId = `pr-file-${mIdx}-${fIdx}`;
      if (fIdx === 0) {
        primaryFileId = fId;
      }
      const fileSyms = (f.symbols ?? []).slice(0, 2).join(", ");
      const labelLines = [
        `[${statusBadge}] ${truncate(shortFileName(f.path), 36)}`,
        `+${f.additions} / -${f.deletions}${fileSyms ? `  \xB7  ${truncate(fileSyms, 28)}` : ""}`
      ].join("\n");
      skeletons.push({
        id: fId,
        type: "rectangle",
        x: ox + 64,
        y: fy,
        width: fileCardW,
        height: fileCardH,
        strokeColor: fStroke,
        backgroundColor: fBg,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2,
        label: {
          text: labelLines,
          fontSize: 17,
          fontFamily: FONT_FAMILY.Nunito,
          textAlign: "left",
          strokeColor: theme.textPrimary
        },
        ...deckMeta2({
          step: fIdx === 0 ? 0 : 1,
          entrance: "slide-right",
          duration: 420,
          delay: fIdx * 80
        })
      });
    });
    if (mod.files.length > 4) {
      skeletons.push({
        type: "text",
        x: ox + 64,
        y: fileStartY + 4 * (fileCardH + fileCardGap) + 2,
        text: `+ ${mod.files.length - 4} more file${mod.files.length - 4 === 1 ? "" : "s"} in ${mod.label}`,
        fontSize: 15,
        fontFamily: FONT_FAMILY.Nunito,
        strokeColor: theme.textMuted
      });
    }
    const topFile = shownFiles[0];
    const snippetMeta = analyzePatchMetadata(topFile?.patch);
    const diffBody = snippetMeta.snippetLines.length > 0 ? snippetMeta.snippetLines.slice(0, 10).join("\n") : [
      `// ${shortFileName(topFile.path)}`,
      `// Status: ${topFile.status.toUpperCase()}`,
      `// Lines: +${topFile.additions} added, -${topFile.deletions} removed`,
      "",
      ...mod.symbols.length ? mod.symbols.slice(0, 5).map((s) => `+ fn ${s}(...)`) : ["+ Architectural update ready for review"]
    ].join("\n");
    const codeCardId = `pr-diff-${mIdx}`;
    skeletons.push({
      id: codeCardId,
      type: "rectangle",
      x: ox + 642,
      y: oy + 190,
      width: 574,
      height: 446,
      strokeColor: theme.cardStroke,
      backgroundColor: theme.cardBg,
      fillStyle: "solid",
      roundness: { type: 3 },
      strokeWidth: 2,
      label: {
        text: diffBody,
        fontSize: 16,
        fontFamily: FONT_FAMILY.Cascadia,
        textAlign: "left",
        strokeColor: theme.textPrimary
      },
      ...deckMeta2({
        step: 2,
        entrance: "fade",
        duration: 460
      })
    });
    if (primaryFileId) {
      skeletons.push({
        type: "arrow",
        x: ox + 64 + fileCardW,
        y: fileStartY + fileCardH / 2,
        points: [
          [0, 0],
          [642 - (64 + fileCardW), 0]
        ],
        strokeColor: pal.stroke,
        strokeWidth: 2.5,
        start: { id: primaryFileId },
        end: { id: codeCardId },
        ...deckMeta2({
          step: 2,
          entrance: "draw-on",
          duration: 560
        })
      });
    }
    pushSlide({
      frameId: moduleFrameIds[mIdx],
      x: ox,
      y: oy,
      title: `${mod.label} (+${mod.additions}/-${mod.deletions})`,
      transition: "zoom-dive",
      transitionDuration: 840,
      flightArc: 0.56,
      easing: "expo-out",
      notes: [
        `Module dive: ${mod.label} (${mod.files.length} files, +${mod.additions} / -${mod.deletions}).`,
        `Files: ${mod.files.map((f) => `${f.path} (+${f.additions}/-${f.deletions})`).join(", ")}.`,
        mod.symbols.length ? `Touched symbols: ${mod.symbols.join(", ")}.` : ""
      ].filter(Boolean).join("\n"),
      skeletons
    });
  });
  const beforeX = baseX - 800;
  const beforeY = (h + 320) * 2;
  const afterX = baseX + 800;
  const afterY = beforeY;
  let magicMovePairs = 0;
  {
    const skeletons = [
      {
        type: "rectangle",
        x: beforeX + 64,
        y: beforeY + 44,
        width: 240,
        height: 36,
        strokeColor: theme.textMuted,
        backgroundColor: theme.cardBg,
        fillStyle: "solid",
        roundness: { type: 3 },
        label: {
          text: `BEFORE \xB7 ${truncate(input.baseBranch || "main", 20)}`,
          fontSize: 14,
          fontFamily: FONT_FAMILY["Comic Shanns"],
          strokeColor: theme.textMuted
        },
        ...deckMeta2({ step: 0, entrance: "pop", magicId: "pr-mm-stage-badge" })
      },
      {
        type: "text",
        x: beforeX + 64,
        y: beforeY + 94,
        text: "Before This PR \u2014 Baseline Architecture",
        fontSize: 38,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
        ...deckMeta2({ step: 0, entrance: "slide-up", magicId: "pr-mm-headline" })
      },
      {
        type: "text",
        x: beforeX + 64,
        y: beforeY + 148,
        text: "Hit \u2192 to watch Magic Move morph the baseline architecture into the PR diff",
        fontSize: 18,
        fontFamily: FONT_FAMILY.Nunito,
        strokeColor: theme.textMuted
      }
    ];
    const beforeMods = modules.filter((m) => !m.isAllAdded);
    const listToShow = beforeMods.length > 0 ? beforeMods : modules;
    const cardW = Math.min(260, Math.floor((w - 160 - (listToShow.length - 1) * 34) / Math.max(1, listToShow.length)));
    const cardH = 175;
    const gap = 34;
    const totalW = listToShow.length * cardW + (listToShow.length - 1) * gap;
    const startX = beforeX + Math.round((w - totalW) / 2);
    listToShow.forEach((mod, idx) => {
      const mx = startX + idx * (cardW + gap);
      const my = beforeY + 265 + (idx % 2 === 0 ? 0 : 28);
      const isRemoved = mod.isAllRemoved;
      if (!isRemoved) {
        magicMovePairs++;
      }
      skeletons.push({
        type: "rectangle",
        x: mx,
        y: my,
        width: cardW,
        height: cardH,
        strokeColor: isRemoved ? "#c92a2a" : theme.textMuted,
        backgroundColor: isRemoved ? theme.editorTheme === "dark" ? "#3c1a1e" : "#fff0f0" : theme.cardBg,
        strokeStyle: isRemoved ? "dashed" : "solid",
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2,
        label: {
          text: `${truncate(mod.label, 20)}
${isRemoved ? `-${mod.deletions} (removed)` : "baseline"}`,
          fontSize: 17,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary
        },
        ...deckMeta2({
          step: 0,
          entrance: "fade",
          ...isRemoved ? {} : { magicId: `pr-mm-mod-${mod.key}` }
        })
      });
    });
    pushSlide({
      frameId: beforeFrameId,
      x: beforeX,
      y: beforeY,
      title: "Before PR \u2014 Baseline",
      transition: "spatial-swoop",
      transitionDuration: 760,
      flightArc: 0.34,
      easing: "expo-out",
      notes: `Baseline state on ${input.baseBranch || "main"} before applying this PR. Advance once to trigger the 60fps Magic Move transformation!`,
      skeletons
    });
  }
  {
    const skeletons = [
      {
        type: "rectangle",
        x: afterX + 64,
        y: afterY + 44,
        width: 280,
        height: 36,
        strokeColor: "#2b8a3e",
        backgroundColor: theme.editorTheme === "dark" ? "#183622" : "#d3f9d8",
        fillStyle: "solid",
        roundness: { type: 3 },
        label: {
          text: `AFTER PR \xB7 +${totalAdd} / -${totalDel}`,
          fontSize: 14,
          fontFamily: FONT_FAMILY["Comic Shanns"],
          strokeColor: "#2b8a3e"
        },
        ...deckMeta2({ step: 0, entrance: "none", magicId: "pr-mm-stage-badge" })
      },
      {
        type: "text",
        x: afterX + 64,
        y: afterY + 94,
        text: "After This PR \u2014 Upgraded Architecture",
        fontSize: 38,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary,
        ...deckMeta2({ step: 0, entrance: "none", magicId: "pr-mm-headline" })
      },
      {
        type: "text",
        x: afterX + 64,
        y: afterY + 148,
        text: "Modified modules morph into position \xB7 New paths draw-on live",
        fontSize: 18,
        fontFamily: FONT_FAMILY.Nunito,
        strokeColor: theme.textMuted
      }
    ];
    const afterMods = modules.filter((m) => !m.isAllRemoved);
    const listToShow = afterMods.length > 0 ? afterMods : modules;
    const cardW = Math.min(265, Math.floor((w - 160 - (listToShow.length - 1) * 34) / Math.max(1, listToShow.length)));
    const cardH = 195;
    const gap = 34;
    const totalW = listToShow.length * cardW + (listToShow.length - 1) * gap;
    const startX = afterX + Math.round((w - totalW) / 2);
    const afterIds = [];
    const afterPos = [];
    listToShow.forEach((mod, idx) => {
      const mx = startX + idx * (cardW + gap);
      const my = afterY + 245;
      const pal = moduleColors[idx % moduleColors.length];
      const isNew = mod.isAllAdded;
      const elId = `pr-after-${mod.key}-${idx}`;
      afterIds.push(elId);
      afterPos.push({ x: mx, y: my });
      skeletons.push({
        id: elId,
        type: "rectangle",
        x: mx,
        y: my,
        width: cardW,
        height: cardH,
        strokeColor: isNew ? "#2b8a3e" : pal.stroke,
        backgroundColor: isNew ? theme.editorTheme === "dark" ? "#183622" : "#d3f9d8" : pal.bg,
        fillStyle: "hachure",
        roundness: { type: 3 },
        strokeWidth: 2.8,
        label: {
          text: `${isNew ? "\u2726 NEW: " : ""}${truncate(mod.label, 18)}
+${mod.additions} / -${mod.deletions}
${mod.files.length} file${mod.files.length === 1 ? "" : "s"}`,
          fontSize: 17,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary
        },
        ...deckMeta2({
          step: isNew ? 1 : 0,
          entrance: isNew ? "pop" : "none",
          duration: 460,
          ...isNew ? {} : { magicId: `pr-mm-mod-${mod.key}` }
        })
      });
    });
    for (let i = 0; i < afterIds.length - 1; i++) {
      skeletons.push({
        type: "arrow",
        x: afterPos[i].x + cardW,
        y: afterPos[i].y + cardH / 2,
        points: [
          [0, 0],
          [gap, 0]
        ],
        strokeColor: theme.accent,
        strokeWidth: 2.8,
        start: { id: afterIds[i] },
        end: { id: afterIds[i + 1] },
        ...deckMeta2({
          step: 1,
          entrance: "draw-on",
          duration: 540,
          delay: i * 110
        })
      });
    }
    magicMovePairs += 2;
    pushSlide({
      frameId: afterFrameId,
      x: afterX,
      y: afterY,
      title: "After PR \u2014 Magic Move Diff",
      transition: "magic-move",
      transitionDuration: 960,
      flightArc: 0.16,
      easing: "ease-in-out",
      notes: `After applying "${input.title}": ${modules.length} subsystems updated (+${totalAdd} / -${totalDel}).`,
      skeletons
    });
  }
  {
    const ox = baseX;
    const oy = (h + 320) * 3;
    const sortedByChurn = [...files].sort(
      (a2, b2) => b2.additions + b2.deletions - (a2.additions + a2.deletions)
    );
    const testFiles = files.filter(
      (f) => /(test|spec|__tests__)/i.test(f.path)
    );
    const kpis = [
      {
        label: "FILES CHANGED",
        value: `${files.length}`,
        sub: `${modules.length} subsystems`,
        stroke: theme.accent,
        bg: theme.accentSoft
      },
      {
        label: "LINE DELTA",
        value: `+${totalAdd} / -${totalDel}`,
        sub: `Net ${totalAdd - totalDel >= 0 ? "+" : ""}${totalAdd - totalDel} LOC`,
        stroke: theme.secondary,
        bg: theme.secondarySoft
      },
      {
        label: "TEST COVERAGE",
        value: `${testFiles.length} test file${testFiles.length === 1 ? "" : "s"}`,
        sub: testFiles.length > 0 ? "Tests updated in PR" : "No test files in diff",
        stroke: testFiles.length > 0 ? "#2b8a3e" : theme.highlight,
        bg: testFiles.length > 0 ? theme.editorTheme === "dark" ? "#183622" : "#d3f9d8" : theme.highlightSoft
      }
    ];
    const skeletons = [
      {
        type: "text",
        x: ox + 64,
        y: oy + 48,
        text: "Review Hotspots & Verification",
        fontSize: 40,
        fontFamily: FONT_FAMILY.Excalifont,
        strokeColor: theme.textPrimary
      }
    ];
    kpis.forEach((kpi, idx) => {
      skeletons.push({
        type: "rectangle",
        x: ox + 64 + idx * 392,
        y: oy + 124,
        width: 368,
        height: 152,
        strokeColor: kpi.stroke,
        backgroundColor: kpi.bg,
        fillStyle: "solid",
        roundness: { type: 3 },
        strokeWidth: 2.2,
        label: {
          text: `${kpi.label}
${kpi.value}
${kpi.sub}`,
          fontSize: 20,
          fontFamily: FONT_FAMILY.Excalifont,
          strokeColor: theme.textPrimary
        },
        ...deckMeta2({
          step: 0,
          entrance: "pop",
          duration: 380,
          delay: idx * 90
        })
      });
    });
    const hotspotLines = sortedByChurn.slice(0, 4).map(
      (f, i) => `${i + 1}.  ${truncate(f.path, 52)}   (+${f.additions} / -${f.deletions})`
    );
    skeletons.push({
      type: "rectangle",
      x: ox + 64,
      y: oy + 312,
      width: w - 128,
      height: 318,
      strokeColor: theme.cardStroke,
      backgroundColor: theme.cardBg,
      fillStyle: "solid",
      roundness: { type: 3 },
      strokeWidth: 2,
      label: {
        text: `TOP REVIEW HOTSPOTS

${hotspotLines.join("\n\n")}`,
        fontSize: 19,
        fontFamily: FONT_FAMILY.Cascadia,
        textAlign: "left",
        strokeColor: theme.textPrimary
      },
      ...deckMeta2({
        step: 1,
        entrance: "slide-up",
        duration: 460
      })
    });
    pushSlide({
      frameId: summaryFrameId,
      x: ox,
      y: oy,
      title: "Review Hotspots",
      transition: "spatial-swoop",
      transitionDuration: 760,
      flightArc: 0.34,
      easing: "expo-out",
      notes: [
        `PR Review Checklist for "${input.title}":`,
        ...sortedByChurn.slice(0, 5).map((f) => `- Check ${f.path} (+${f.additions}/-${f.deletions})`)
      ].join("\n"),
      skeletons
    });
  }
  const combined = [...existingElements, ...newElements];
  api.updateScene({
    elements: syncInvalidIndices(combined),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY
  });
  applyThemeAndMasterToDeck(api, settings, {
    updateSlideSurfaces: false,
    syncMasterOverlays: true
  });
  return {
    slideCount: slideOrder,
    moduleCount: modules.length,
    fileCount: files.length,
    additions: totalAdd,
    deletions: totalDel,
    magicMovePairs,
    zoomDivePortals: modules.length
  };
};
var SAMPLE_12_FILE_PR = {
  kind: "pr",
  title: "feat(realtime): zero-copy CRDT edge sync + embed player",
  subtitle: "nyfeblade/excalideck \xB7 main \u2190 feat/edge-crdt-embed \xB7 by @nyfeblade",
  repoName: "nyfeblade/excalideck",
  pullNumber: 142,
  author: "nyfeblade",
  baseBranch: "main",
  headBranch: "feat/edge-crdt-embed",
  url: "https://github.com/nyfeblade/excalideck/pull/142",
  files: [
    {
      path: "excalidraw-app/components/StageViewport.tsx",
      status: "modified",
      additions: 68,
      deletions: 24,
      symbols: ["StageViewport", "useEmbedChrome"],
      imports: ["../deck/embedPlayer", "../deck/animationEngine"],
      patch: `@@ -14,6 +14,12 @@ export const StageViewport = () => {
+ import { parseEmbedConfig } from "../deck/embedPlayer";
+ const embed = parseEmbedConfig();
- const showChrome = true;
+ const showChrome = !embed.embed;
+ return <CanvasStage chrome={showChrome} fps={60} />;`
    },
    {
      path: "excalidraw-app/components/ZoomDiveOverlay.tsx",
      status: "added",
      additions: 94,
      deletions: 0,
      symbols: ["ZoomDiveOverlay", "DiveBreadcrumb"],
      imports: ["../deck/deckEngine"],
      patch: `@@ -0,0 +1,12 @@
+ export const ZoomDiveOverlay = ({ portals, onDive }) => {
+   return portals.map((p) => (
+     <button onClick={() => onDive(p.targetSlideId)}>
+       \u21B5 Dive into {p.targetTitle}
+     </button>
+   ));
+ };`
    },
    {
      path: "excalidraw-app/api/edgeSyncRoute.ts",
      status: "modified",
      additions: 52,
      deletions: 19,
      symbols: ["handleDeltaPush", "negotiateBinaryStream"],
      imports: ["../deck/crdtEngine", "../data/LocalData"],
      patch: `@@ -22,5 +22,10 @@ export async function handleDeltaPush(req: Request) {
- const fullDoc = await req.json();
+ const delta = decodeBinaryDelta(await req.arrayBuffer());
+ const merged = applyDeltaToCRDT(delta);
+ broadcastPeers(merged.diff);`
    },
    {
      path: "excalidraw-app/api/deckFeedEndpoint.ts",
      status: "added",
      additions: 41,
      deletions: 0,
      symbols: ["serveEmbedDeckJson"],
      imports: ["../data/LocalData"]
    },
    {
      path: "excalidraw-app/deck/embedPlayer.ts",
      status: "added",
      additions: 112,
      deletions: 0,
      symbols: ["parseEmbedConfig", "applyDeckPayloadToApi"],
      imports: ["./deckEngine"],
      patch: `@@ -0,0 +1,10 @@
+ export const parseEmbedConfig = (search: string) => {
+   const p = new URLSearchParams(search);
+   return { embed: p.get("embed") === "1", deckUrl: p.get("deckUrl") };
+ };`
    },
    {
      path: "excalidraw-app/deck/animationEngine.ts",
      status: "modified",
      additions: 36,
      deletions: 11,
      symbols: ["transitionToSlide", "animateMagicMove"],
      imports: ["./deckEngine"]
    },
    {
      path: "excalidraw-app/data/LocalData.ts",
      status: "modified",
      additions: 44,
      deletions: 38,
      symbols: ["saveSceneToIndexedDB", "computeElementsSignature"],
      imports: [],
      patch: `@@ -84,6 +84,9 @@ export class LocalData {
- localStorage.setItem(SCENE_KEY, JSON.stringify(elements));
+ await idbSet(SCENE_KEY, serializeDiff(elements));
+ // Keeps WebKit SQLite WAL flat at 28 KB!`
    },
    {
      path: "excalidraw-app/data/legacySnapshotStore.ts",
      status: "removed",
      additions: 0,
      deletions: 64,
      symbols: ["writeBase64Snapshot"],
      imports: []
    },
    {
      path: "macos/Sources/main.swift",
      status: "modified",
      additions: 28,
      deletions: 8,
      symbols: ["openMainWindow", "windowWillClose"],
      imports: [],
      patch: `@@ -340,4 +340,6 @@ func openMainWindow() {
+ window.isReleasedWhenClosed = false
+ popup.isReleasedWhenClosed = false`
    },
    {
      path: "cli/excalideck.ts",
      status: "added",
      additions: 88,
      deletions: 0,
      symbols: ["runBuildCommand", "runCheckCommand"],
      imports: ["../excalidraw-app/deck/deckChecker"]
    },
    {
      path: "excalidraw-app/deck/__tests__/embedAndPr.test.ts",
      status: "added",
      additions: 74,
      deletions: 0,
      symbols: ["testEmbedPlayer", "testPRSpatialKeynote"],
      imports: ["../embedPlayer"]
    },
    {
      path: "excalidraw-app/deck/__tests__/localDataWal.test.ts",
      status: "modified",
      additions: 19,
      deletions: 4,
      symbols: ["testIdleZeroWrites"],
      imports: ["../../data/LocalData"]
    }
  ]
};

// excalidraw-app/deck/pptxImporter.ts
init_define_import_meta_env();
var inflateRawBytes = async (compressed) => {
  if (typeof DecompressionStream === "undefined") {
    throw new Error(
      "This runtime does not support native DecompressionStream('deflate-raw') required to unpack .pptx files."
    );
  }
  const ds = new DecompressionStream("deflate-raw");
  const writer = ds.writable.getWriter();
  const chunk = new Uint8Array(compressed.byteLength);
  chunk.set(compressed);
  const writePromise = writer.write(chunk).then(() => writer.close());
  const reader = ds.readable.getReader();
  const parts = [];
  let total = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) {
      break;
    }
    if (value) {
      parts.push(value);
      total += value.byteLength;
    }
  }
  await writePromise;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.byteLength;
  }
  return out;
};
var extractZipArchive = async (bytes) => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder("utf-8");
  const minOffset = Math.max(0, bytes.byteLength - 65557);
  let eocdOffset = -1;
  for (let i = bytes.byteLength - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 101010256) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error("Invalid .pptx archive: missing ZIP End of Central Directory.");
  }
  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const centralDirSize = view.getUint32(eocdOffset + 12, true);
  const centralDirOffset = view.getUint32(eocdOffset + 16, true);
  const files = /* @__PURE__ */ new Map();
  let cursor = centralDirOffset;
  const cdEnd = Math.min(bytes.byteLength, centralDirOffset + centralDirSize);
  for (let idx = 0; idx < totalEntries && cursor + 46 <= cdEnd; idx++) {
    const sig = view.getUint32(cursor, true);
    if (sig !== 33639248) {
      break;
    }
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);
    const rawName = decoder.decode(
      bytes.subarray(cursor + 46, cursor + 46 + nameLen)
    );
    const normName = rawName.replace(/\\/g, "/").replace(/^\/+/, "");
    cursor += 46 + nameLen + extraLen + commentLen;
    if (!normName || normName.endsWith("/")) {
      continue;
    }
    if (localHeaderOffset + 30 > bytes.byteLength || view.getUint32(localHeaderOffset, true) !== 67324752) {
      continue;
    }
    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > bytes.byteLength) {
      continue;
    }
    const slice = bytes.subarray(dataStart, dataEnd);
    if (method === 0) {
      files.set(normName, slice);
    } else if (method === 8) {
      files.set(normName, await inflateRawBytes(slice));
    }
  }
  return files;
};
var decodeXmlEntities = (s) => s.replace(
  /&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g,
  (_, entity) => {
    if (entity === "amp") {
      return "&";
    }
    if (entity === "lt") {
      return "<";
    }
    if (entity === "gt") {
      return ">";
    }
    if (entity === "quot") {
      return '"';
    }
    if (entity === "apos") {
      return "'";
    }
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      const cp = parseInt(entity.slice(2), 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
    }
    if (entity.startsWith("#")) {
      const cp = parseInt(entity.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
    }
    return "";
  }
);
var localTagName = (tag) => {
  const colon = tag.indexOf(":");
  return colon === -1 ? tag : tag.slice(colon + 1);
};
var parseXml = (input) => {
  const root = {
    tag: "#root",
    localName: "#root",
    attrs: {},
    children: [],
    text: ""
  };
  const stack = [root];
  const len = input.length;
  let i = 0;
  while (i < len) {
    const lt = input.indexOf("<", i);
    if (lt === -1) {
      const tail = input.slice(i);
      if (tail) {
        stack[stack.length - 1].text += decodeXmlEntities(tail);
      }
      break;
    }
    if (lt > i) {
      const chunk = input.slice(i, lt);
      stack[stack.length - 1].text += decodeXmlEntities(chunk);
    }
    if (input.startsWith("<!--", lt)) {
      const end = input.indexOf("-->", lt + 4);
      i = end === -1 ? len : end + 3;
      continue;
    }
    if (input.startsWith("<![CDATA[", lt)) {
      const end = input.indexOf("]]>", lt + 9);
      const body = end === -1 ? input.slice(lt + 9) : input.slice(lt + 9, end);
      stack[stack.length - 1].text += body;
      i = end === -1 ? len : end + 3;
      continue;
    }
    if (input[lt + 1] === "?" || input[lt + 1] === "!") {
      const end = input.indexOf(">", lt + 2);
      i = end === -1 ? len : end + 1;
      continue;
    }
    if (input[lt + 1] === "/") {
      const end = input.indexOf(">", lt + 2);
      if (stack.length > 1) {
        stack.pop();
      }
      i = end === -1 ? len : end + 1;
      continue;
    }
    let cursor = lt + 1;
    while (cursor < len && !/[\s/>]/.test(input[cursor])) {
      cursor++;
    }
    const tag = input.slice(lt + 1, cursor);
    const attrs = {};
    let selfClosing = false;
    while (cursor < len) {
      while (cursor < len && /\s/.test(input[cursor])) {
        cursor++;
      }
      if (cursor >= len) {
        break;
      }
      if (input[cursor] === ">") {
        cursor++;
        break;
      }
      if (input[cursor] === "/" && input[cursor + 1] === ">") {
        selfClosing = true;
        cursor += 2;
        break;
      }
      const nameStart = cursor;
      while (cursor < len && !/[\s=/>]/.test(input[cursor])) {
        cursor++;
      }
      const attrName = input.slice(nameStart, cursor);
      while (cursor < len && /\s/.test(input[cursor])) {
        cursor++;
      }
      let attrVal = "";
      if (input[cursor] === "=") {
        cursor++;
        while (cursor < len && /\s/.test(input[cursor])) {
          cursor++;
        }
        const quote = input[cursor];
        if (quote === '"' || quote === "'") {
          cursor++;
          const valStart = cursor;
          const closeQ = input.indexOf(quote, valStart);
          if (closeQ === -1) {
            attrVal = input.slice(valStart);
            cursor = len;
          } else {
            attrVal = decodeXmlEntities(input.slice(valStart, closeQ));
            cursor = closeQ + 1;
          }
        } else {
          const valStart = cursor;
          while (cursor < len && !/[\s/>]/.test(input[cursor])) {
            cursor++;
          }
          attrVal = decodeXmlEntities(input.slice(valStart, cursor));
        }
      }
      if (attrName) {
        attrs[attrName] = attrVal;
        const localAttr = localTagName(attrName);
        if (!(localAttr in attrs)) {
          attrs[localAttr] = attrVal;
        }
      }
    }
    const node = {
      tag,
      localName: localTagName(tag),
      attrs,
      children: [],
      text: ""
    };
    stack[stack.length - 1].children.push(node);
    if (!selfClosing) {
      stack.push(node);
    }
    i = cursor;
  }
  return root;
};
var findChild = (node, localName) => node?.children.find((c) => c.localName === localName);
var findChildren = (node, localName) => node ? node.children.filter((c) => c.localName === localName) : [];
var findDescendant = (node, localName) => {
  if (!node) {
    return void 0;
  }
  for (const child of node.children) {
    if (child.localName === localName) {
      return child;
    }
    const nested = findDescendant(child, localName);
    if (nested) {
      return nested;
    }
  }
  return void 0;
};
var findDescendants = (node, localName, out = []) => {
  if (!node) {
    return out;
  }
  for (const child of node.children) {
    if (child.localName === localName) {
      out.push(child);
    }
    findDescendants(child, localName, out);
  }
  return out;
};
var DEFAULT_THEME_COLORS = {
  dk1: "#1b1b1f",
  lt1: "#ffffff",
  dk2: "#3d3d4e",
  lt2: "#f5f5fa",
  accent1: "#6965db",
  accent2: "#1971c2",
  accent3: "#e8590c",
  accent4: "#2b8a3e",
  accent5: "#7048e8",
  accent6: "#0c8599",
  hlink: "#1971c2",
  folHlink: "#5f3dc4",
  bg1: "#ffffff",
  tx1: "#1b1b1f",
  bg2: "#f5f5fa",
  tx2: "#3d3d4e"
};
var clamp255 = (n) => Math.max(0, Math.min(255, Math.round(n)));
var applyColorModifiers = (hex, colorNode) => {
  const clean = hex.replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return hex;
  }
  let r = parseInt(clean.slice(0, 2), 16);
  let g = parseInt(clean.slice(2, 4), 16);
  let b2 = parseInt(clean.slice(4, 6), 16);
  const tint = findChild(colorNode, "tint");
  if (tint?.attrs.val) {
    const f = parseInt(tint.attrs.val, 10) / 1e5;
    if (Number.isFinite(f)) {
      r = r * f + 255 * (1 - f);
      g = g * f + 255 * (1 - f);
      b2 = b2 * f + 255 * (1 - f);
    }
  }
  const shade = findChild(colorNode, "shade");
  if (shade?.attrs.val) {
    const f = parseInt(shade.attrs.val, 10) / 1e5;
    if (Number.isFinite(f)) {
      r *= f;
      g *= f;
      b2 *= f;
    }
  }
  const lumMod = findChild(colorNode, "lumMod");
  const lumOff = findChild(colorNode, "lumOff");
  if (lumMod?.attrs.val || lumOff?.attrs.val) {
    const mod = lumMod?.attrs.val ? parseInt(lumMod.attrs.val, 10) / 1e5 : 1;
    const off = lumOff?.attrs.val ? parseInt(lumOff.attrs.val, 10) / 1e5 : 0;
    r = r * mod + 255 * off;
    g = g * mod + 255 * off;
    b2 = b2 * mod + 255 * off;
  }
  return `#${clamp255(r).toString(16).padStart(2, "0")}${clamp255(g).toString(16).padStart(2, "0")}${clamp255(b2).toString(16).padStart(2, "0")}`;
};
var extractColorFromFillNode = (fillParent, themeColors) => {
  if (!fillParent) {
    return { color: null };
  }
  if (findChild(fillParent, "noFill")) {
    return { color: null, isNoFill: true };
  }
  const solidFill = fillParent.localName === "solidFill" ? fillParent : findChild(fillParent, "solidFill");
  const gradFill = !solidFill ? findChild(fillParent, "gradFill") : void 0;
  const colorHolder = solidFill ?? (gradFill ? findDescendant(gradFill, "gs") : void 0);
  if (!colorHolder) {
    return { color: null };
  }
  const srgb = findChild(colorHolder, "srgbClr");
  if (srgb?.attrs.val && /^[0-9a-fA-F]{6}$/.test(srgb.attrs.val)) {
    const alphaNode = findChild(srgb, "alpha");
    const opacity = alphaNode?.attrs.val ? Math.max(5, Math.min(100, Math.round(parseInt(alphaNode.attrs.val, 10) / 1e3))) : void 0;
    return {
      color: applyColorModifiers(`#${srgb.attrs.val.toLowerCase()}`, srgb),
      opacity
    };
  }
  const scheme = findChild(colorHolder, "schemeClr");
  if (scheme?.attrs.val) {
    const base = themeColors[scheme.attrs.val] ?? DEFAULT_THEME_COLORS[scheme.attrs.val] ?? "#1b1b1f";
    const alphaNode = findChild(scheme, "alpha");
    const opacity = alphaNode?.attrs.val ? Math.max(5, Math.min(100, Math.round(parseInt(alphaNode.attrs.val, 10) / 1e3))) : void 0;
    return {
      color: applyColorModifiers(base, scheme),
      opacity
    };
  }
  const sys = findChild(colorHolder, "sysClr");
  if (sys?.attrs.lastClr && /^[0-9a-fA-F]{6}$/.test(sys.attrs.lastClr)) {
    return { color: `#${sys.attrs.lastClr.toLowerCase()}` };
  }
  return { color: null };
};
var resolveRelativeZipPath = (baseFile, target) => {
  const cleanTarget = target.replace(/\\/g, "/");
  if (cleanTarget.startsWith("/")) {
    return cleanTarget.slice(1);
  }
  const baseParts = baseFile.split("/");
  baseParts.pop();
  for (const seg of cleanTarget.split("/")) {
    if (!seg || seg === ".") {
      continue;
    }
    if (seg === "..") {
      baseParts.pop();
    } else {
      baseParts.push(seg);
    }
  }
  return baseParts.join("/");
};
var getRelsPathFor = (partPath) => {
  const slash = partPath.lastIndexOf("/");
  if (slash === -1) {
    return `_rels/${partPath}.rels`;
  }
  return `${partPath.slice(0, slash)}/_rels/${partPath.slice(slash + 1)}.rels`;
};
var uint8ArrayToBase64 = (bytes) => {
  let binary = "";
  const chunkSize = 32768;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode.apply(null, Array.from(slice));
  }
  if (typeof btoa === "function") {
    return btoa(binary);
  }
  return Buffer.from(bytes).toString("base64");
};
var inferImageMimeType = (filePath) => {
  const ext = filePath.split(".").pop()?.toLowerCase() ?? "";
  switch (ext) {
    case "png":
      return "image/png";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "gif":
      return "image/gif";
    case "webp":
      return "image/webp";
    case "svg":
      return "image/svg+xml";
    case "bmp":
      return "image/bmp";
    default:
      return null;
  }
};
var mapPptxFontFamily = (typeface) => {
  if (!typeface) {
    return FONT_FAMILY.Nunito;
  }
  const lower = typeface.toLowerCase();
  if (/(mono|consolas|courier|menlo|fira code|jetbrains|cascadia|source code)/i.test(lower)) {
    return FONT_FAMILY.Cascadia;
  }
  if (/(comic|chalk|marker|virgil|excalifont|hand|caveat|kalam)/i.test(lower)) {
    return FONT_FAMILY.Excalifont;
  }
  return FONT_FAMILY.Nunito;
};
var parseXfrm = (xfrm, scaleX, scaleY) => {
  if (!xfrm) {
    return null;
  }
  const off = findChild(xfrm, "off");
  const ext = findChild(xfrm, "ext");
  if (!off || !ext) {
    return null;
  }
  const rawX = parseFloat(off.attrs.x ?? "NaN");
  const rawY = parseFloat(off.attrs.y ?? "NaN");
  const rawW = parseFloat(ext.attrs.cx ?? "NaN");
  const rawH = parseFloat(ext.attrs.cy ?? "NaN");
  if (!Number.isFinite(rawX) || !Number.isFinite(rawY) || !Number.isFinite(rawW) || !Number.isFinite(rawH)) {
    return null;
  }
  const rotRaw = parseFloat(xfrm.attrs.rot ?? "0");
  const angle2 = Number.isFinite(rotRaw) ? rotRaw / 6e4 * Math.PI / 180 : 0;
  return {
    x: rawX * scaleX,
    y: rawY * scaleY,
    w: rawW * scaleX,
    h: rawH * scaleY,
    angle: angle2,
    flipH: xfrm.attrs.flipH === "1" || xfrm.attrs.flipH === "true",
    flipV: xfrm.attrs.flipV === "1" || xfrm.attrs.flipV === "true"
  };
};
var extractTextBlock = (txBody, themeColors, ptToPx, defaultFontSizePt, defaultTextColor) => {
  if (!txBody) {
    return null;
  }
  const bodyPr = findChild(txBody, "bodyPr");
  const anchor = bodyPr?.attrs.anchor;
  const verticalAlign = anchor === "ctr" ? "middle" : anchor === "b" ? "bottom" : "top";
  const paragraphs = findChildren(txBody, "p");
  if (!paragraphs.length) {
    return null;
  }
  const lines = [];
  let detectedSizePt = null;
  let detectedColor = null;
  let detectedFontFamily = null;
  let detectedAlign = "left";
  let alignLocked = false;
  let anyBold = false;
  let autoNumCounter = 0;
  for (const p of paragraphs) {
    const pPr = findChild(p, "pPr");
    if (!alignLocked && pPr?.attrs.algn) {
      if (pPr.attrs.algn === "ctr") {
        detectedAlign = "center";
      } else if (pPr.attrs.algn === "r") {
        detectedAlign = "right";
      } else {
        detectedAlign = "left";
      }
      alignLocked = true;
    }
    let bulletPrefix = "";
    const hasNoBullet = Boolean(findChild(pPr, "buNone"));
    const buChar = findChild(pPr, "buChar");
    const buAutoNum = findChild(pPr, "buAutoNum");
    const lvl = parseInt(pPr?.attrs.lvl ?? "0", 10) || 0;
    const indent = lvl > 0 ? "  ".repeat(Math.min(lvl, 3)) : "";
    if (!hasNoBullet && buChar?.attrs.char) {
      bulletPrefix = `${indent}${buChar.attrs.char} `;
    } else if (!hasNoBullet && buAutoNum) {
      autoNumCounter++;
      bulletPrefix = `${indent}${autoNumCounter}. `;
    } else {
      autoNumCounter = 0;
    }
    let lineText = "";
    let onlySlideNum = true;
    for (const child of p.children) {
      if (child.localName === "r") {
        onlySlideNum = false;
        const rPr = findChild(child, "rPr");
        if (rPr?.attrs.sz && detectedSizePt === null) {
          const sz = parseInt(rPr.attrs.sz, 10) / 100;
          if (Number.isFinite(sz) && sz > 0) {
            detectedSizePt = sz;
          }
        }
        if (rPr?.attrs.b === "1" || rPr?.attrs.b === "true") {
          anyBold = true;
        }
        if (!detectedColor && rPr) {
          const col = extractColorFromFillNode(rPr, themeColors);
          if (col.color) {
            detectedColor = col.color;
          }
        }
        if (detectedFontFamily === null && rPr) {
          const latin = findChild(rPr, "latin");
          if (latin?.attrs.typeface) {
            detectedFontFamily = mapPptxFontFamily(latin.attrs.typeface);
          }
        }
        const tNode = findChild(child, "t");
        if (tNode) {
          lineText += tNode.text;
        }
      } else if (child.localName === "br") {
        lineText += "\n";
      } else if (child.localName === "fld") {
        if (child.attrs.type !== "slidenum") {
          onlySlideNum = false;
          const tNode = findChild(child, "t");
          if (tNode) {
            lineText += tNode.text;
          }
        }
      }
    }
    if (onlySlideNum && !lineText.trim()) {
      continue;
    }
    const cleanedLine = lineText.replace(/\u000b/g, "\n");
    if (cleanedLine.trim()) {
      lines.push(`${bulletPrefix}${cleanedLine}`);
    } else if (lines.length > 0) {
      lines.push("");
    }
  }
  while (lines.length > 0 && !lines[lines.length - 1].trim()) {
    lines.pop();
  }
  const fullText = lines.join("\n").trim();
  if (!fullText) {
    return null;
  }
  const finalSizePt = detectedSizePt ?? defaultFontSizePt;
  const fontSizePx = Math.max(12, Math.min(88, Math.round(finalSizePt * ptToPx)));
  return {
    text: fullText,
    fontSizePx,
    fontFamily: detectedFontFamily ?? FONT_FAMILY.Nunito,
    color: detectedColor ?? defaultTextColor,
    textAlign: detectedAlign,
    verticalAlign,
    isBold: anyBold
  };
};
var extractNotesText = (notesXml) => {
  const spNodes = findDescendants(notesXml, "sp");
  const blocks = [];
  for (const sp of spNodes) {
    const ph = findDescendant(sp, "ph");
    if (ph && ph.attrs.type && ph.attrs.type !== "body") {
      continue;
    }
    const txBody = findChild(sp, "txBody");
    if (!txBody) {
      continue;
    }
    const paras = findChildren(txBody, "p");
    for (const p of paras) {
      let line3 = "";
      for (const child of p.children) {
        if (child.localName === "r") {
          const t = findChild(child, "t");
          if (t) {
            line3 += t.text;
          }
        } else if (child.localName === "br") {
          line3 += "\n";
        } else if (child.localName === "fld" && child.attrs.type !== "slidenum") {
          const t = findChild(child, "t");
          if (t) {
            line3 += t.text;
          }
        }
      }
      if (line3.trim()) {
        blocks.push(line3.trimEnd());
      }
    }
  }
  return blocks.join("\n").trim();
};
var isDarkHex = (hex) => {
  const clean = hex.replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return false;
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b2 = parseInt(clean.slice(4, 6), 16);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b2 < 115;
};
var parsePptxBuffer = async (bytes, fallbackTitle = "Imported PowerPoint") => {
  const zip = await extractZipArchive(bytes);
  const textDecoder = new TextDecoder("utf-8");
  const readXmlPart = (partPath) => {
    const raw = zip.get(partPath);
    if (!raw) {
      return null;
    }
    return parseXml(textDecoder.decode(raw));
  };
  const readRelsMap = (partPath) => {
    const map = /* @__PURE__ */ new Map();
    const relsXml = readXmlPart(getRelsPathFor(partPath));
    if (!relsXml) {
      return map;
    }
    for (const rel of findDescendants(relsXml, "Relationship")) {
      const id = rel.attrs.Id;
      const target = rel.attrs.Target;
      const type = rel.attrs.Type ?? "";
      if (id && target) {
        map.set(id, {
          target: resolveRelativeZipPath(partPath, target),
          type
        });
      }
    }
    return map;
  };
  let title = fallbackTitle;
  let author = "";
  const coreXml = readXmlPart("docProps/core.xml");
  if (coreXml) {
    const tNode = findDescendant(coreXml, "title");
    if (tNode?.text.trim()) {
      title = tNode.text.trim();
    }
    const cNode = findDescendant(coreXml, "creator");
    if (cNode?.text.trim()) {
      author = cNode.text.trim();
    }
  }
  const presPath = "ppt/presentation.xml";
  const presXml = readXmlPart(presPath);
  if (!presXml) {
    throw new Error("Invalid .pptx file: missing ppt/presentation.xml.");
  }
  const presRels = readRelsMap(presPath);
  const sldSz = findDescendant(presXml, "sldSz");
  const slideCx = parseFloat(sldSz?.attrs.cx ?? "12192000") || 12192e3;
  const slideCy = parseFloat(sldSz?.attrs.cy ?? "6858000") || 6858e3;
  const aspectRatio = slideCx / Math.max(1, slideCy) < 1.52 ? "4:3" : "16:9";
  const dims = SLIDE_DIMENSIONS[aspectRatio];
  const scaleX = dims.width / slideCx;
  const scaleY = dims.height / slideCy;
  const ptToPx = 12700 * ((scaleX + scaleY) / 2);
  const themeColors = { ...DEFAULT_THEME_COLORS };
  let themePath = "ppt/theme/theme1.xml";
  for (const rel of presRels.values()) {
    if (rel.type.endsWith("/theme")) {
      themePath = rel.target;
      break;
    }
  }
  const themeXml = readXmlPart(themePath);
  if (themeXml) {
    const clrScheme = findDescendant(themeXml, "clrScheme");
    if (clrScheme) {
      for (const child of clrScheme.children) {
        const srgb = findChild(child, "srgbClr");
        const sys = findChild(child, "sysClr");
        const val = srgb?.attrs.val || sys?.attrs.lastClr;
        if (val && /^[0-9a-fA-F]{6}$/.test(val)) {
          themeColors[child.localName] = `#${val.toLowerCase()}`;
        }
      }
      themeColors.bg1 = themeColors.lt1;
      themeColors.tx1 = themeColors.dk1;
      themeColors.bg2 = themeColors.lt2;
      themeColors.tx2 = themeColors.dk2;
    }
  }
  const slidePaths = [];
  const sldIds = findDescendants(presXml, "sldId");
  for (const sldId of sldIds) {
    const rId = sldId.attrs["r:id"] || sldId.attrs.id;
    const rel = rId ? presRels.get(rId) : void 0;
    if (rel?.target && zip.has(rel.target)) {
      slidePaths.push(rel.target);
    }
  }
  if (slidePaths.length === 0) {
    const fallback = [...zip.keys()].filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k)).sort((a2, b2) => {
      const na = parseInt(a2.match(/slide(\d+)/i)?.[1] ?? "0", 10);
      const nb = parseInt(b2.match(/slide(\d+)/i)?.[1] ?? "0", 10);
      return na - nb;
    });
    slidePaths.push(...fallback);
  }
  if (slidePaths.length === 0) {
    throw new Error("No slides found inside this .pptx presentation.");
  }
  const layoutCache = /* @__PURE__ */ new Map();
  const getLayoutInfo = (layoutPath) => {
    if (!layoutPath) {
      return { bgColor: null, placeholders: /* @__PURE__ */ new Map() };
    }
    const cached = layoutCache.get(layoutPath);
    if (cached) {
      return cached;
    }
    const placeholders = /* @__PURE__ */ new Map();
    let bgColor = null;
    const xml = readXmlPart(layoutPath);
    if (xml) {
      const bgPr = findDescendant(xml, "bgPr");
      bgColor = extractColorFromFillNode(bgPr, themeColors).color;
      for (const sp of findDescendants(xml, "sp")) {
        const ph = findDescendant(sp, "ph");
        const xfrm = findDescendant(sp, "xfrm");
        const box = parseXfrm(xfrm, scaleX, scaleY);
        if (ph && box) {
          const phKey = `${ph.attrs.type ?? "body"}:${ph.attrs.idx ?? ""}`;
          placeholders.set(phKey, box);
          if (ph.attrs.type && !placeholders.has(ph.attrs.type)) {
            placeholders.set(ph.attrs.type, box);
          }
        }
      }
      if (!bgColor) {
        const layoutRels = readRelsMap(layoutPath);
        for (const rel of layoutRels.values()) {
          if (rel.type.endsWith("/slideMaster")) {
            const masterXml = readXmlPart(rel.target);
            const masterBg = extractColorFromFillNode(
              findDescendant(masterXml ?? void 0, "bgPr"),
              themeColors
            ).color;
            if (masterBg) {
              bgColor = masterBg;
            }
            break;
          }
        }
      }
    }
    const info = { bgColor, placeholders };
    layoutCache.set(layoutPath, info);
    return info;
  };
  const mediaFileIdMap = /* @__PURE__ */ new Map();
  const binaryFiles = {};
  const getOrRegisterMedia = (mediaPath) => {
    const existing = mediaFileIdMap.get(mediaPath);
    if (existing) {
      return existing;
    }
    const raw = zip.get(mediaPath);
    if (!raw) {
      return null;
    }
    const mimeType = inferImageMimeType(mediaPath);
    if (!mimeType) {
      return null;
    }
    const fileId = `pptx-${randomId()}`;
    const b64 = uint8ArrayToBase64(raw);
    const now = Date.now();
    binaryFiles[fileId] = {
      id: fileId,
      mimeType,
      dataURL: `data:${mimeType};base64,${b64}`,
      created: now,
      lastRetrieved: now
    };
    mediaFileIdMap.set(mediaPath, fileId);
    return fileId;
  };
  const parsedSlides = [];
  for (let sIdx = 0; sIdx < slidePaths.length; sIdx++) {
    const slidePath = slidePaths[sIdx];
    const slideXml = readXmlPart(slidePath);
    if (!slideXml) {
      continue;
    }
    const slideRels = readRelsMap(slidePath);
    let layoutPath;
    let notesPath;
    for (const rel of slideRels.values()) {
      if (rel.type.endsWith("/slideLayout")) {
        layoutPath = rel.target;
      } else if (rel.type.endsWith("/notesSlide")) {
        notesPath = rel.target;
      }
    }
    const layoutInfo = getLayoutInfo(layoutPath);
    let notes = "";
    if (notesPath) {
      const notesXml = readXmlPart(notesPath);
      if (notesXml) {
        notes = extractNotesText(notesXml);
      }
    }
    const cSld = findDescendant(slideXml, "cSld");
    const bgNode = findChild(cSld, "bg");
    const bgPr = findChild(bgNode, "bgPr");
    const bgRef = findChild(bgNode, "bgRef");
    const slideBgColor = extractColorFromFillNode(bgPr, themeColors).color ?? extractColorFromFillNode(bgRef, themeColors).color ?? layoutInfo.bgColor ?? themeColors.bg1 ?? "#ffffff";
    const defaultTextColor = isDarkHex(slideBgColor) ? "#f1f3f5" : themeColors.tx1 || "#1b1b1f";
    const skeletons = [];
    const images = [];
    let slideTitle = cSld?.attrs.name?.trim() || "";
    if (/^slide\s*\d*$/i.test(slideTitle)) {
      slideTitle = "";
    }
    let fallbackHeading = "";
    let fallbackHeadingSize = 0;
    const mapGroupBox = (childBox, parentTransform) => {
      if (!parentTransform) {
        return childBox;
      }
      return {
        ...childBox,
        x: parentTransform.tx + (childBox.x - parentTransform.chOffX) * parentTransform.sx,
        y: parentTransform.ty + (childBox.y - parentTransform.chOffY) * parentTransform.sy,
        w: childBox.w * parentTransform.sx,
        h: childBox.h * parentTransform.sy
      };
    };
    const walkShapeTree = (container, groupTransform) => {
      if (!container) {
        return;
      }
      for (const node of container.children) {
        if (node.localName === "grpSp") {
          const grpSpPr = findChild(node, "grpSpPr");
          const xfrm = findChild(grpSpPr, "xfrm");
          const grpBox = parseXfrm(xfrm, scaleX, scaleY);
          const chOff = findChild(xfrm, "chOff");
          const chExt = findChild(xfrm, "chExt");
          if (grpBox && chOff && chExt) {
            const mappedGrp = mapGroupBox(grpBox, groupTransform);
            const chW = (parseFloat(chExt.attrs.cx ?? "1") || 1) * scaleX;
            const chH = (parseFloat(chExt.attrs.cy ?? "1") || 1) * scaleY;
            const chOffX = (parseFloat(chOff.attrs.x ?? "0") || 0) * scaleX;
            const chOffY = (parseFloat(chOff.attrs.y ?? "0") || 0) * scaleY;
            walkShapeTree(node, {
              tx: mappedGrp.x,
              ty: mappedGrp.y,
              sx: chW > 0 ? mappedGrp.w / chW : 1,
              sy: chH > 0 ? mappedGrp.h / chH : 1,
              chOffX,
              chOffY
            });
          } else {
            walkShapeTree(node, groupTransform);
          }
          continue;
        }
        if (node.localName === "pic") {
          const spPr = findChild(node, "spPr");
          const rawBox = parseXfrm(findChild(spPr, "xfrm"), scaleX, scaleY);
          const blip = findDescendant(node, "blip");
          const rId = blip?.attrs["r:embed"] || blip?.attrs.embed;
          const rel = rId ? slideRels.get(rId) : void 0;
          if (rawBox && rel?.target) {
            const fileId = getOrRegisterMedia(rel.target);
            if (fileId) {
              const box = mapGroupBox(rawBox, groupTransform);
              images.push({
                fileId,
                x: box.x,
                y: box.y,
                width: Math.max(8, box.w),
                height: Math.max(8, box.h),
                angle: box.angle
              });
            }
          }
          continue;
        }
        if (node.localName === "cxnSp") {
          const spPr = findChild(node, "spPr");
          const rawBox = parseXfrm(findChild(spPr, "xfrm"), scaleX, scaleY);
          if (!rawBox) {
            continue;
          }
          const box = mapGroupBox(rawBox, groupTransform);
          const ln = findChild(spPr, "ln");
          const strokeInfo = extractColorFromFillNode(ln, themeColors);
          const strokeColor = strokeInfo.color ?? themeColors.accent1 ?? "#6965db";
          const strokeWidth = ln?.attrs.w ? Math.max(1.5, Math.min(6, parseFloat(ln.attrs.w) / 12700 * 1.25)) : 2.2;
          const dashVal = findChild(ln, "prstDash")?.attrs.val ?? "";
          const strokeStyle = dashVal.includes("dot") ? "dotted" : dashVal.includes("dash") ? "dashed" : "solid";
          const headEnd = findChild(ln, "headEnd")?.attrs.type;
          const tailEnd = findChild(ln, "tailEnd")?.attrs.type;
          const hasStartArrow = Boolean(headEnd && headEnd !== "none");
          const hasEndArrow = Boolean(tailEnd && tailEnd !== "none");
          const sx = box.flipH ? box.w : 0;
          const sy = box.flipV ? box.h : 0;
          const ex = box.flipH ? 0 : box.w;
          const ey = box.flipV ? 0 : box.h;
          skeletons.push({
            type: hasStartArrow || hasEndArrow ? "arrow" : "line",
            x: box.x + sx,
            y: box.y + sy,
            points: [
              [0, 0],
              [ex - sx, ey - sy]
            ],
            strokeColor,
            strokeWidth,
            strokeStyle,
            startArrowhead: hasStartArrow ? "arrow" : null,
            endArrowhead: hasEndArrow ? "arrow" : null
          });
          continue;
        }
        if (node.localName === "graphicFrame") {
          const tbl = findDescendant(node, "tbl");
          if (!tbl) {
            continue;
          }
          const rawBox = parseXfrm(findChild(node, "xfrm"), scaleX, scaleY);
          if (!rawBox) {
            continue;
          }
          const box = mapGroupBox(rawBox, groupTransform);
          const gridCols = findDescendants(findChild(tbl, "tblGrid"), "gridCol");
          const rows = findChildren(tbl, "tr");
          if (!gridCols.length || !rows.length) {
            continue;
          }
          const rawColWidths = gridCols.map(
            (c) => parseFloat(c.attrs.w ?? "1000000") || 1e6
          );
          const sumColW = rawColWidths.reduce((a2, b2) => a2 + b2, 0) || 1;
          const colWidths = rawColWidths.map((cw) => cw / sumColW * box.w);
          const rawRowHeights = rows.map(
            (r) => parseFloat(r.attrs.h ?? "450000") || 45e4
          );
          const sumRowH = rawRowHeights.reduce((a2, b2) => a2 + b2, 0) || 1;
          const rowHeights = rawRowHeights.map((rh) => rh / sumRowH * box.h);
          let curY = box.y;
          rows.forEach((tr, rIdx) => {
            const cells = findChildren(tr, "tc");
            const rh = Math.max(28, rowHeights[rIdx]);
            let curX = box.x;
            cells.forEach((tc, cIdx) => {
              const cw = Math.max(36, colWidths[cIdx] ?? box.w / Math.max(1, cells.length));
              const tcPr = findChild(tc, "tcPr");
              const fill = extractColorFromFillNode(tcPr, themeColors);
              const cellBg = fill.color ?? (rIdx === 0 ? themeColors.accent1 || "#e3e2fe" : rIdx % 2 === 1 ? "#ffffff" : "#f6f6fb");
              const cellDefaultText = isDarkHex(cellBg) ? "#ffffff" : "#1b1b1f";
              const txt = extractTextBlock(
                findChild(tc, "txBody"),
                themeColors,
                ptToPx,
                rIdx === 0 ? 15 : 14,
                cellDefaultText
              );
              skeletons.push({
                type: "rectangle",
                x: curX,
                y: curY,
                width: cw,
                height: rh,
                strokeColor: themeColors.dk2 || "#b8b8c8",
                backgroundColor: cellBg,
                fillStyle: "solid",
                strokeWidth: 1.5,
                ...txt ? {
                  label: {
                    text: txt.text,
                    fontSize: Math.min(20, txt.fontSizePx),
                    fontFamily: txt.fontFamily,
                    strokeColor: txt.color,
                    textAlign: txt.textAlign
                  }
                } : {}
              });
              curX += cw;
            });
            curY += rh;
          });
          continue;
        }
        if (node.localName === "sp") {
          const nvSpPr = findChild(node, "nvSpPr");
          const ph = findDescendant(nvSpPr, "ph");
          const phType = ph?.attrs.type ?? "";
          const phKey = `${phType || "body"}:${ph?.attrs.idx ?? ""}`;
          if (phType === "sldNum" || phType === "dt") {
            continue;
          }
          const spPr = findChild(node, "spPr");
          let rawBox = parseXfrm(findChild(spPr, "xfrm"), scaleX, scaleY);
          if (!rawBox && ph) {
            rawBox = layoutInfo.placeholders.get(phKey) ?? layoutInfo.placeholders.get(phType) ?? null;
          }
          if (!rawBox) {
            if (phType === "title" || phType === "ctrTitle") {
              rawBox = {
                x: 72,
                y: 52,
                w: dims.width - 144,
                h: 96,
                angle: 0,
                flipH: false,
                flipV: false
              };
            } else if (phType === "subTitle") {
              rawBox = {
                x: 72,
                y: 164,
                w: dims.width - 144,
                h: 80,
                angle: 0,
                flipH: false,
                flipV: false
              };
            } else if (phType === "body" || ph) {
              rawBox = {
                x: 72,
                y: 175,
                w: dims.width - 144,
                h: dims.height - 245,
                angle: 0,
                flipH: false,
                flipV: false
              };
            } else {
              continue;
            }
          }
          const box = mapGroupBox(rawBox, groupTransform);
          if (box.w < 2 && box.h < 2) {
            continue;
          }
          const prstGeom = findChild(spPr, "prstGeom")?.attrs.prst ?? "";
          const fillInfo = extractColorFromFillNode(spPr, themeColors);
          const ln = findChild(spPr, "ln");
          const lineInfo = extractColorFromFillNode(ln, themeColors);
          const styleNode = findChild(node, "style");
          const styleFillRef = !fillInfo.color && !fillInfo.isNoFill ? extractColorFromFillNode(findChild(styleNode, "fillRef"), themeColors) : { color: null };
          const styleLnRef = !lineInfo.color && !lineInfo.isNoFill ? extractColorFromFillNode(findChild(styleNode, "lnRef"), themeColors) : { color: null };
          const cNvSpPr = findChild(nvSpPr, "cNvSpPr");
          const isExplicitTextBox = cNvSpPr?.attrs.txBox === "1" || cNvSpPr?.attrs.txBox === "true" || Boolean(ph);
          const bgColor = fillInfo.color ?? (isExplicitTextBox ? null : styleFillRef.color);
          const strokeColor = lineInfo.color ?? (isExplicitTextBox ? null : styleLnRef.color);
          const hasVisibleBox = Boolean(bgColor || strokeColor);
          const defaultPt = phType === "title" || phType === "ctrTitle" ? 36 : phType === "subTitle" ? 22 : 18;
          const boxTextDefaultColor = bgColor ? isDarkHex(bgColor) ? "#ffffff" : "#1b1b1f" : defaultTextColor;
          const txBlock = extractTextBlock(
            findChild(node, "txBody"),
            themeColors,
            ptToPx,
            defaultPt,
            boxTextDefaultColor
          );
          if (txBlock?.text) {
            const firstLine = txBlock.text.split("\n")[0].trim();
            if ((phType === "title" || phType === "ctrTitle") && !slideTitle) {
              slideTitle = firstLine;
            } else if (box.y < dims.height * 0.42 && txBlock.fontSizePx > fallbackHeadingSize) {
              fallbackHeading = firstLine;
              fallbackHeadingSize = txBlock.fontSizePx;
            }
          }
          if (!hasVisibleBox && !txBlock) {
            continue;
          }
          if (prstGeom === "line" || prstGeom === "straightConnector1") {
            skeletons.push({
              type: "line",
              x: box.x,
              y: box.y,
              points: [
                [0, 0],
                [box.w, box.h]
              ],
              strokeColor: strokeColor ?? themeColors.accent1 ?? "#6965db",
              strokeWidth: ln?.attrs.w ? Math.max(1.5, Math.min(6, parseFloat(ln.attrs.w) / 12700 * 1.25)) : 2
            });
            continue;
          }
          if (!hasVisibleBox && txBlock) {
            skeletons.push({
              type: "text",
              x: box.x,
              y: box.y,
              width: Math.max(40, box.w),
              text: txBlock.text,
              fontSize: txBlock.fontSizePx,
              fontFamily: txBlock.fontFamily,
              strokeColor: txBlock.color,
              textAlign: txBlock.textAlign,
              angle: box.angle
            });
            continue;
          }
          const shapeType = prstGeom === "ellipse" || prstGeom === "oval" ? "ellipse" : prstGeom === "diamond" || prstGeom === "flowChartDecision" ? "diamond" : "rectangle";
          const isRounded = shapeType === "rectangle" && (prstGeom === "roundRect" || prstGeom === "snip2SameRect" || prstGeom.includes("Round") || prstGeom === "flowChartTerminator");
          const strokeWidth = ln?.attrs.w ? Math.max(1.5, Math.min(6, parseFloat(ln.attrs.w) / 12700 * 1.25)) : strokeColor ? 2 : 1;
          const dashVal = findChild(ln, "prstDash")?.attrs.val ?? "";
          const strokeStyle = dashVal.includes("dot") ? "dotted" : dashVal.includes("dash") ? "dashed" : "solid";
          skeletons.push({
            type: shapeType,
            x: box.x,
            y: box.y,
            width: Math.max(16, box.w),
            height: Math.max(16, box.h),
            angle: box.angle,
            strokeColor: strokeColor ?? bgColor ?? "#1b1b1f",
            backgroundColor: bgColor ?? "transparent",
            fillStyle: "solid",
            strokeWidth,
            strokeStyle,
            opacity: fillInfo.opacity ?? 100,
            roundness: isRounded ? { type: 3 } : null,
            ...txBlock ? {
              label: {
                text: txBlock.text,
                fontSize: txBlock.fontSizePx,
                fontFamily: txBlock.fontFamily,
                strokeColor: txBlock.color,
                textAlign: txBlock.textAlign,
                verticalAlign: txBlock.verticalAlign
              }
            } : {}
          });
        }
      }
    };
    walkShapeTree(findChild(cSld, "spTree"), null);
    parsedSlides.push({
      index: sIdx,
      title: (slideTitle || fallbackHeading || `Slide ${sIdx + 1}`).slice(0, 72),
      notes,
      backgroundColor: slideBgColor,
      skeletons,
      images
    });
  }
  return {
    title: title || fallbackTitle,
    author,
    aspectRatio,
    slideWidth: dims.width,
    slideHeight: dims.height,
    slides: parsedSlides,
    files: binaryFiles
  };
};
var insertImportedPptxIntoDeck = (api, parsed, settings, options = {}) => {
  const mode = options.mode ?? "replace";
  const existingElements = mode === "replace" ? [] : [...api.getSceneElements()];
  const existingSlides = mode === "replace" ? [] : resolveSlides(existingElements, settings);
  const startOrder = existingSlides.length;
  const baseOffsetX = existingSlides.length ? Math.max(...existingSlides.map((s) => s.frame.x + s.frame.width)) + 260 : 0;
  const fileValues = Object.values(parsed.files);
  if (fileValues.length > 0) {
    api.addFiles(fileValues);
  }
  const w = parsed.slideWidth;
  const h = parsed.slideHeight;
  const newElements = [];
  let firstSlideId = null;
  let totalChildren = 0;
  let totalImages = 0;
  let notesImported = 0;
  parsed.slides.forEach((slide, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const ox = baseOffsetX + col * (w + 260);
    const oy = row * (h + 220);
    const frameId = randomId();
    if (idx === 0) {
      firstSlideId = frameId;
    }
    if (slide.notes.trim()) {
      notesImported++;
    }
    const imgElements = slide.images.map((img) => {
      totalImages++;
      return newImageElement({
        type: "image",
        x: ox + img.x,
        y: oy + img.y,
        width: img.width,
        height: img.height,
        angle: img.angle,
        fileId: img.fileId,
        status: "saved",
        frameId
      });
    });
    const shiftedSkeletons = slide.skeletons.map((sk) => ({
      ...sk,
      x: (sk.x ?? 0) + ox,
      y: (sk.y ?? 0) + oy
    }));
    const convertedVector = shiftedSkeletons.length ? convertToExcalidrawElements(shiftedSkeletons, {
      regenerateIds: true
    }).map((el) => ({ ...el, frameId })) : [];
    const frame = newFrameElement({
      x: ox,
      y: oy,
      width: w,
      height: h,
      name: slide.title,
      customData: {
        excalideck: {
          ...DEFAULT_SLIDE_DATA,
          isSlide: true,
          order: startOrder + idx,
          transition: settings.defaultTransition,
          transitionDuration: settings.defaultDuration,
          backgroundColor: slide.backgroundColor,
          pattern: "none",
          notes: slide.notes
        }
      }
    });
    frame.id = frameId;
    const slideChildren = [...imgElements, ...convertedVector];
    totalChildren += slideChildren.length;
    newElements.push(...slideChildren, frame);
  });
  const combined = [...existingElements, ...newElements];
  api.updateScene({
    elements: syncInvalidIndices(combined),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY
  });
  if (options.autoAnimate && parsed.slides.length > 0) {
    runAutomaticaAnimator(
      api,
      { ...settings, aspectRatio: parsed.aspectRatio },
      options.autoAnimateOptions ?? {
        style: "editorial-sketch",
        pacing: "click-beats",
        intensity: "light",
        choreographTransitions: true
      }
    );
  }
  return {
    slidesImported: parsed.slides.length,
    elementsImported: totalChildren,
    imagesImported: totalImages,
    notesImported,
    firstSlideId,
    aspectRatio: parsed.aspectRatio,
    deckTitle: parsed.title
  };
};

// cli/excalideck.ts
var installHeadlessTextMetrics = () => {
  if (typeof globalThis.window === "undefined") {
    globalThis.window = globalThis;
  }
  setCustomTextMetricsProvider({
    getLineWidth(text, fontString) {
      const sizeMatch = fontString.match(/(\d+(?:\.\d+)?)px/);
      const fontSize = sizeMatch ? parseFloat(sizeMatch[1]) : 20;
      const isMono = /cascadia|comic shanns|monospace/i.test(fontString);
      const isHand = /excalifont|virgil/i.test(fontString);
      const baseFactor = isMono ? 0.61 : isHand ? 0.56 : 0.54;
      let width = 0;
      for (const ch of text) {
        if (ch === " ") {
          width += fontSize * 0.32;
        } else if ("ilI1.,|:;'!`".includes(ch)) {
          width += fontSize * (isMono ? 0.61 : 0.29);
        } else if ("mwMW@%#&".includes(ch)) {
          width += fontSize * (isMono ? 0.61 : 0.78);
        } else {
          width += fontSize * baseFactor;
        }
      }
      return width;
    }
  });
};
var createHeadlessApi = (theme = "light") => {
  let elements = [];
  let appState = {
    theme,
    viewBackgroundColor: "#f5f5fa"
  };
  const files = {};
  const api = {
    getSceneElements: () => elements,
    getSceneElementsIncludingDeleted: () => elements,
    getAppState: () => appState,
    getFiles: () => files,
    updateScene: (patch) => {
      if (patch.elements) {
        elements = patch.elements;
      }
      if (patch.appState) {
        appState = { ...appState, ...patch.appState };
      }
    },
    addFiles: (newFiles) => {
      for (const f of newFiles) {
        if (f?.id) {
          files[f.id] = f;
        }
      }
    },
    setToast: () => {
    }
  };
  return {
    api,
    getElements: () => elements,
    getAppState: () => appState,
    getFiles: () => files
  };
};
var DEFAULT_CLI_SETTINGS = {
  title: "Untitled Excalideck",
  author: "",
  themeId: "sketch-light",
  aspectRatio: "16:9",
  showSlideNumbers: true,
  footerText: "Excalideck",
  defaultTransition: "spatial-swoop",
  defaultDuration: 720
};
var parseCliArgs = (argv) => {
  const [command = "help", ...rest] = argv;
  const positionals = [];
  const flags = {};
  const booleanFlags = /* @__PURE__ */ new Set([
    "help",
    "h",
    "json",
    "report-json",
    "strict",
    "check",
    "no-numbers",
    "no-animate",
    "demo"
  ]);
  for (let i = 0; i < rest.length; i++) {
    const token = rest[i];
    if (token.startsWith("--")) {
      const eqIdx = token.indexOf("=");
      if (eqIdx !== -1) {
        flags[token.slice(2, eqIdx)] = token.slice(eqIdx + 1);
      } else {
        const key = token.slice(2);
        if (booleanFlags.has(key)) {
          flags[key] = true;
        } else if (i + 1 < rest.length && !rest[i + 1].startsWith("--")) {
          flags[key] = rest[++i];
        } else {
          flags[key] = true;
        }
      }
    } else if (token.startsWith("-") && token.length === 2) {
      const short = token.slice(1);
      const map = {
        o: "out",
        t: "theme",
        f: "format",
        h: "help"
      };
      const mapped = map[short] ?? short;
      if (booleanFlags.has(mapped)) {
        flags[mapped] = true;
      } else if (i + 1 < rest.length) {
        flags[mapped] = rest[++i];
      } else {
        flags[mapped] = true;
      }
    } else {
      positionals.push(token);
    }
  }
  return { command, positionals, flags };
};
var normalizeIntensity = (raw) => {
  if (!raw || raw === true) {
    return "balanced";
  }
  const v = String(raw).toLowerCase().trim();
  if (v === "none" || v === "off" || v === "false") {
    return "none";
  }
  if (v === "minimal" || v === "pop" || v === "whole-pop" || v === "whole") {
    return "minimal";
  }
  if (v === "light" || v === "grouped" || v === "grouped-light") {
    return "light";
  }
  if (v === "cinematic" || v === "full" || v === "full-sketch" || v === "sketch") {
    return "cinematic";
  }
  return "balanced";
};
var normalizeStyle = (raw) => {
  const v = String(raw || "editorial-sketch").toLowerCase();
  if (v === "whiteboard" || v === "kinetic" || v === "calm") {
    return v;
  }
  return "editorial-sketch";
};
var normalizePacing = (raw) => String(raw || "").toLowerCase() === "auto-cascade" ? "auto-cascade" : "click-beats";
var normalizeTheme = (raw) => {
  const v = String(raw || "sketch-light").toLowerCase();
  return v in DECK_THEMES ? v : "sketch-light";
};
var normalizeAspect = (raw) => String(raw || "") === "4:3" ? "4:3" : "16:9";
var ensureParentDir = (filePath) => {
  fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
};
var writeOutputs = (opts) => {
  const written = [];
  let targetJson = opts.jsonOut;
  let targetHtml = opts.htmlOut;
  if (!targetJson && !targetHtml) {
    const out = opts.outPath;
    const fmt = (opts.format || "").toLowerCase();
    if (fmt === "both") {
      const stem = out ? out.replace(/\.(excalideck\.json|json|html)$/i, "") : opts.defaultStem;
      targetJson = `${stem}.excalideck.json`;
      targetHtml = `${stem}.html`;
    } else if (fmt === "html" || out && /\.html?$/i.test(out)) {
      targetHtml = out || `${opts.defaultStem}.html`;
    } else {
      targetJson = out || `${opts.defaultStem}.excalideck.json`;
    }
  }
  if (targetJson) {
    const payload = buildExcalideckJsonPayload(opts.elements, opts.settings, {
      appState: opts.appState,
      files: opts.files
    });
    ensureParentDir(targetJson);
    fs.writeFileSync(targetJson, JSON.stringify(payload, null, 2), "utf8");
    written.push(path.resolve(targetJson));
  }
  if (targetHtml) {
    const slides = resolveSlides(opts.elements, opts.settings).filter(
      (s) => !s.data.skip
    );
    const theme = getDeckTheme(opts.settings.themeId);
    const htmlSlides = slides.map((s) => ({
      title: s.title,
      notes: s.data.notes || "",
      svg: renderSlideToHeadlessSvg(s, opts.settings, opts.files),
      bg: s.data.backgroundColor || theme.slideBg
    }));
    const html = buildStandaloneHtmlDocument(opts.settings.title, htmlSlides);
    ensureParentDir(targetHtml);
    fs.writeFileSync(targetHtml, html, "utf8");
    written.push(path.resolve(targetHtml));
  }
  return written;
};
var printCheckReportHuman = (report, label) => {
  const badge = report.ok ? "PASS" : "FAIL";
  console.log(
    `
[Excalideck Check: ${badge}] ${label} \u2014 ${report.summary.slides} slides, ${report.summary.elements} elements`
  );
  console.log(
    `  Errors: ${report.summary.errors}  Warnings: ${report.summary.warnings}  Info: ${report.summary.infos}`
  );
  if (report.issues.length === 0) {
    console.log("  No overlapping boxes, clipped text, or framing issues detected.");
    return;
  }
  console.log("");
  for (const issue of report.issues) {
    const sev = issue.severity.toUpperCase().padEnd(7);
    const loc = issue.slideIndex >= 0 ? `Slide ${issue.slideIndex + 1} (${issue.slideTitle})` : "Deck";
    console.log(`  ${sev} [${issue.code}] ${loc}`);
    console.log(`          ${issue.message}`);
    console.log(`          Fix: ${issue.suggestion}`);
  }
};
var runImportPptxCommand = async (parsed) => {
  const inputPath = parsed.positionals[0];
  if (!inputPath) {
    console.error(
      "Usage: excalideck import <deck.pptx> [-o out.excalideck.json|out.html] [--animate light|balanced|none] [--check]"
    );
    process.exit(1);
  }
  const absIn = path.resolve(inputPath);
  if (!fs.existsSync(absIn)) {
    console.error(`Input file not found: ${absIn}`);
    process.exit(1);
  }
  const rawBytes = new Uint8Array(fs.readFileSync(absIn));
  const stem = path.basename(absIn).replace(/\.pptx$/i, "");
  const parsedPptx = await parsePptxBuffer(rawBytes, stem);
  const themeId = normalizeTheme(parsed.flags.theme);
  const title = typeof parsed.flags.title === "string" ? parsed.flags.title : parsedPptx.title || stem;
  const settings = {
    ...DEFAULT_CLI_SETTINGS,
    title,
    author: typeof parsed.flags.author === "string" ? parsed.flags.author : parsedPptx.author,
    themeId,
    aspectRatio: parsedPptx.aspectRatio,
    showSlideNumbers: !parsed.flags["no-numbers"],
    footerText: typeof parsed.flags.footer === "string" ? parsed.flags.footer : DEFAULT_CLI_SETTINGS.footerText
  };
  const theme = getDeckTheme(themeId);
  const harness = createHeadlessApi(theme.editorTheme);
  const intensity = parsed.flags["no-animate"] ? "none" : parsed.flags.animate !== void 0 ? normalizeIntensity(parsed.flags.animate) : "none";
  const result = insertImportedPptxIntoDeck(harness.api, parsedPptx, settings, {
    mode: "replace",
    autoAnimate: intensity !== "none",
    autoAnimateOptions: intensity !== "none" ? {
      style: normalizeStyle(parsed.flags.style),
      pacing: normalizePacing(parsed.flags.pacing),
      intensity,
      choreographTransitions: true
    } : void 0
  });
  if (typeof parsed.flags.layout === "string") {
    const layout = parsed.flags.layout.toLowerCase();
    if (["strip", "grid", "spiral", "diagonal"].includes(layout)) {
      arrangeSlidesSpatially(harness.api, layout, settings);
    }
  }
  const elements = harness.getElements();
  const checkReport = checkDeckScene(elements, settings, {
    strict: Boolean(parsed.flags.strict)
  });
  const written = writeOutputs({
    elements,
    settings,
    appState: harness.getAppState(),
    files: harness.getFiles(),
    outPath: typeof parsed.flags.out === "string" ? parsed.flags.out : void 0,
    jsonOut: typeof parsed.flags["json-out"] === "string" ? parsed.flags["json-out"] : void 0,
    htmlOut: typeof parsed.flags["html-out"] === "string" ? parsed.flags["html-out"] : void 0,
    format: typeof parsed.flags.format === "string" ? parsed.flags.format : void 0,
    defaultStem: path.join(path.dirname(absIn), stem)
  });
  if (parsed.flags["report-json"] || parsed.flags.json) {
    console.log(
      JSON.stringify(
        {
          ok: parsed.flags.check || parsed.flags.strict ? checkReport.ok : true,
          title: settings.title,
          ...result,
          outputs: written,
          check: checkReport
        },
        null,
        2
      )
    );
  } else {
    console.log(
      `Imported PowerPoint "${settings.title}" (${result.slidesImported} slides, ${result.elementsImported} elements, ${result.imagesImported} images, ${result.notesImported} notes, aspect=${result.aspectRatio})`
    );
    for (const file of written) {
      console.log(`  -> ${file}`);
    }
    if (parsed.flags.check || parsed.flags.strict || checkReport.summary.errors > 0) {
      printCheckReportHuman(checkReport, path.basename(absIn));
    }
  }
  if ((parsed.flags.check || parsed.flags.strict) && !checkReport.ok) {
    process.exit(1);
  }
};
var runBuildCommand = async (parsed) => {
  const inputPath = parsed.positionals[0];
  if (!inputPath) {
    console.error("Usage: excalideck build <input.md | input.pptx> [-o out.excalideck.json|out.html] [options]");
    process.exit(1);
  }
  if (/\.pptx$/i.test(inputPath)) {
    await runImportPptxCommand(parsed);
    return;
  }
  const absIn = path.resolve(inputPath);
  if (!fs.existsSync(absIn)) {
    console.error(`Input file not found: ${absIn}`);
    process.exit(1);
  }
  const markdown = fs.readFileSync(absIn, "utf8");
  const parsedSlides = parseMarkdownToSlides(markdown);
  const stem = path.basename(absIn).replace(/\.[^.]+$/, "");
  const title = typeof parsed.flags.title === "string" ? parsed.flags.title : parsedSlides[0]?.title || stem;
  const themeId = normalizeTheme(parsed.flags.theme);
  const settings = {
    ...DEFAULT_CLI_SETTINGS,
    title,
    author: typeof parsed.flags.author === "string" ? parsed.flags.author : "",
    themeId,
    aspectRatio: normalizeAspect(parsed.flags.aspect),
    showSlideNumbers: !parsed.flags["no-numbers"],
    footerText: typeof parsed.flags.footer === "string" ? parsed.flags.footer : DEFAULT_CLI_SETTINGS.footerText
  };
  const theme = getDeckTheme(themeId);
  const harness = createHeadlessApi(theme.editorTheme);
  const slideCount = generateDeckFromMarkdown(
    harness.api,
    markdown,
    settings,
    "replace"
  );
  if (typeof parsed.flags.layout === "string") {
    const layout = parsed.flags.layout.toLowerCase();
    if (["strip", "grid", "spiral", "diagonal"].includes(layout)) {
      arrangeSlidesSpatially(harness.api, layout, settings);
    }
  }
  let autoReport = null;
  const intensity = parsed.flags["no-animate"] ? "none" : normalizeIntensity(parsed.flags.animate);
  if (intensity !== "none" && slideCount > 0) {
    autoReport = runAutomaticaAnimator(harness.api, settings, {
      style: normalizeStyle(parsed.flags.style),
      pacing: normalizePacing(parsed.flags.pacing),
      intensity,
      choreographTransitions: true
    });
  }
  const elements = harness.getElements();
  const checkReport = checkDeckScene(elements, settings, {
    strict: Boolean(parsed.flags.strict)
  });
  const written = writeOutputs({
    elements,
    settings,
    appState: harness.getAppState(),
    files: harness.getFiles(),
    outPath: typeof parsed.flags.out === "string" ? parsed.flags.out : void 0,
    jsonOut: typeof parsed.flags["json-out"] === "string" ? parsed.flags["json-out"] : void 0,
    htmlOut: typeof parsed.flags["html-out"] === "string" ? parsed.flags["html-out"] : void 0,
    format: typeof parsed.flags.format === "string" ? parsed.flags.format : void 0,
    defaultStem: path.join(path.dirname(absIn), stem)
  });
  if (parsed.flags["report-json"] || parsed.flags.json) {
    console.log(
      JSON.stringify(
        {
          ok: parsed.flags.check || parsed.flags.strict ? checkReport.ok : true,
          title: settings.title,
          theme: settings.themeId,
          slides: slideCount,
          elements: elements.length,
          outputs: written,
          automatica: autoReport,
          check: checkReport
        },
        null,
        2
      )
    );
  } else {
    console.log(
      `Built Excalideck "${settings.title}" (${slideCount} slides, theme=${settings.themeId}, animate=${intensity})`
    );
    for (const file of written) {
      console.log(`  -> ${file}`);
    }
    if (parsed.flags.check || parsed.flags.strict || checkReport.summary.errors > 0) {
      printCheckReportHuman(checkReport, path.basename(absIn));
    }
  }
  if ((parsed.flags.check || parsed.flags.strict) && !checkReport.ok) {
    process.exit(1);
  }
};
var runCheckCommand = async (parsed) => {
  const inputPath = parsed.positionals[0];
  if (!inputPath) {
    console.error("Usage: excalideck check <deck.excalideck.json | deck.md | deck.pptx> [--strict] [--json]");
    process.exit(1);
  }
  const absIn = path.resolve(inputPath);
  if (!fs.existsSync(absIn)) {
    console.error(`Input file not found: ${absIn}`);
    process.exit(1);
  }
  let elements = [];
  let settings = {
    ...DEFAULT_CLI_SETTINGS,
    themeId: normalizeTheme(parsed.flags.theme),
    aspectRatio: normalizeAspect(parsed.flags.aspect)
  };
  if (/\.pptx$/i.test(absIn)) {
    const parsedPptx = await parsePptxBuffer(
      new Uint8Array(fs.readFileSync(absIn)),
      path.basename(absIn).replace(/\.pptx$/i, "")
    );
    settings = {
      ...settings,
      title: parsedPptx.title,
      aspectRatio: parsedPptx.aspectRatio
    };
    const harness = createHeadlessApi(getDeckTheme(settings.themeId).editorTheme);
    insertImportedPptxIntoDeck(harness.api, parsedPptx, settings, {
      mode: "replace",
      autoAnimate: false
    });
    elements = harness.getElements();
  } else if (/\.md$/i.test(absIn)) {
    const rawText = fs.readFileSync(absIn, "utf8");
    const harness = createHeadlessApi(getDeckTheme(settings.themeId).editorTheme);
    generateDeckFromMarkdown(harness.api, rawText, settings, "replace");
    elements = harness.getElements();
  } else {
    const rawText = fs.readFileSync(absIn, "utf8");
    const json = JSON.parse(rawText);
    if (!Array.isArray(json.elements)) {
      console.error("Invalid Excalideck JSON: missing `elements` array.");
      process.exit(1);
    }
    elements = json.elements;
    if (json.excalideck?.settings) {
      settings = { ...settings, ...json.excalideck.settings };
    }
  }
  const report = checkDeckScene(elements, settings, {
    strict: Boolean(parsed.flags.strict)
  });
  if (parsed.flags.json || parsed.flags["report-json"]) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    printCheckReportHuman(report, path.basename(absIn));
  }
  if (!report.ok) {
    process.exit(1);
  }
};
var runPRCommand = async (parsed) => {
  const targetArg = parsed.positionals[0];
  const gitRange = typeof parsed.flags.git === "string" ? parsed.flags.git : void 0;
  const token = typeof parsed.flags.token === "string" ? parsed.flags.token : process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  let prInput;
  let defaultStem = "pr-flight";
  if (parsed.flags.demo) {
    prInput = SAMPLE_12_FILE_PR;
    defaultStem = "sample-pr-flight";
  } else if (gitRange) {
    const diffOut = execFileSync("git", ["diff", gitRange], {
      encoding: "utf8",
      maxBuffer: 25 * 1024 * 1024
    });
    prInput = parseUnifiedDiff(diffOut, {
      title: typeof parsed.flags.title === "string" ? parsed.flags.title : `PR Flight (${gitRange})`,
      baseBranch: gitRange.split("..")[0] || "main",
      headBranch: gitRange.split("..")[1] || "HEAD"
    });
    defaultStem = `pr-${gitRange.replace(/[^a-z0-9-_]+/gi, "-")}`;
  } else if (targetArg && fs.existsSync(path.resolve(targetArg))) {
    const absPatch = path.resolve(targetArg);
    const diffText = fs.readFileSync(absPatch, "utf8");
    prInput = parseUnifiedDiff(diffText, {
      title: typeof parsed.flags.title === "string" ? parsed.flags.title : path.basename(absPatch).replace(/\.[^.]+$/, "")
    });
    defaultStem = path.join(
      path.dirname(absPatch),
      path.basename(absPatch).replace(/\.[^.]+$/, "")
    );
  } else if (targetArg) {
    const gh = parseGitHubTarget(targetArg);
    if (!gh) {
      console.error(
        `Could not parse "${targetArg}". Pass a GitHub PR URL, owner/repo#123, repo URL, local .patch file, --git main..HEAD, or --demo.`
      );
      process.exit(1);
    }
    if (gh.kind === "pr") {
      prInput = await fetchGitHubPRData(gh.owner, gh.repo, gh.pullNumber, token);
      defaultStem = `${gh.repo}-pr-${gh.pullNumber}`;
    } else {
      prInput = await fetchGitHubRepoData(gh.owner, gh.repo, gh.branch, token);
      defaultStem = `${gh.repo}-architecture`;
    }
  } else {
    console.error(
      "Usage: excalideck pr <github-pr-url | owner/repo#123 | diff.patch | --git main..HEAD | --demo> [-o out.excalideck.json]"
    );
    process.exit(1);
  }
  const themeId = normalizeTheme(parsed.flags.theme);
  const settings = {
    ...DEFAULT_CLI_SETTINGS,
    title: typeof parsed.flags.title === "string" ? parsed.flags.title : prInput.title,
    themeId,
    aspectRatio: normalizeAspect(parsed.flags.aspect),
    showSlideNumbers: !parsed.flags["no-numbers"],
    footerText: typeof parsed.flags.footer === "string" ? parsed.flags.footer : prInput.repoName || "Excalideck PR Flight"
  };
  const harness = createHeadlessApi(getDeckTheme(themeId).editorTheme);
  const result = generatePRSpatialKeynote(
    harness.api,
    prInput,
    settings,
    "replace"
  );
  const elements = harness.getElements();
  const checkReport = checkDeckScene(elements, settings, {
    strict: Boolean(parsed.flags.strict)
  });
  const written = writeOutputs({
    elements,
    settings,
    appState: harness.getAppState(),
    files: harness.getFiles(),
    outPath: typeof parsed.flags.out === "string" ? parsed.flags.out : void 0,
    jsonOut: typeof parsed.flags["json-out"] === "string" ? parsed.flags["json-out"] : void 0,
    htmlOut: typeof parsed.flags["html-out"] === "string" ? parsed.flags["html-out"] : void 0,
    format: typeof parsed.flags.format === "string" ? parsed.flags.format : void 0,
    defaultStem
  });
  if (parsed.flags.json || parsed.flags["report-json"]) {
    console.log(
      JSON.stringify(
        {
          ok: parsed.flags.check || parsed.flags.strict ? checkReport.ok : true,
          title: settings.title,
          ...result,
          outputs: written,
          check: checkReport
        },
        null,
        2
      )
    );
  } else {
    console.log(
      `Built PR Spatial Keynote "${settings.title}" (${result.slideCount} slides, ${result.fileCount} files, +${result.additions}/-${result.deletions}, ${result.zoomDivePortals} Zoom-Dive portals, ${result.magicMovePairs} Magic Move links)`
    );
    for (const file of written) {
      console.log(`  -> ${file}`);
    }
    if (parsed.flags.check || parsed.flags.strict || checkReport.summary.errors > 0) {
      printCheckReportHuman(checkReport, settings.title);
    }
  }
  if ((parsed.flags.check || parsed.flags.strict) && !checkReport.ok) {
    process.exit(1);
  }
};
var runInspectCommand = (parsed) => {
  const inputPath = parsed.positionals[0];
  if (!inputPath) {
    console.error("Usage: excalideck inspect <deck.excalideck.json> [--json]");
    process.exit(1);
  }
  const absIn = path.resolve(inputPath);
  const raw = JSON.parse(fs.readFileSync(absIn, "utf8"));
  const settings = {
    ...DEFAULT_CLI_SETTINGS,
    ...raw.excalideck?.settings ?? {}
  };
  const slides = resolveSlides(raw.elements || [], settings);
  const summary = {
    title: settings.title,
    themeId: settings.themeId,
    aspectRatio: settings.aspectRatio,
    slideCount: slides.length,
    slides: slides.map((s) => {
      const portals = s.elements.map((el) => getElementDeckData(el).zoomTargetSlideId).filter((id) => Boolean(id));
      const magicIds = s.elements.map((el) => getElementDeckData(el).magicId).filter((id) => Boolean(id));
      return {
        index: s.index,
        id: s.id,
        title: s.title,
        transition: s.data.transition,
        maxStep: s.maxStep,
        elementCount: s.elements.filter((e) => !getElementDeckData(e).isMasterElement).length,
        magicMoveCount: magicIds.length,
        zoomDivePortalTargets: portals,
        notes: s.data.notes
      };
    })
  };
  if (parsed.flags.json) {
    console.log(JSON.stringify(summary, null, 2));
    return;
  }
  console.log(
    `Deck: ${summary.title} (${summary.slideCount} slides \xB7 ${summary.themeId} \xB7 ${summary.aspectRatio})`
  );
  for (const s of summary.slides) {
    const extras = [
      s.transition,
      s.maxStep > 0 ? `${s.maxStep} steps` : "0 steps",
      s.magicMoveCount > 0 ? `${s.magicMoveCount} magicId` : null,
      s.zoomDivePortalTargets.length > 0 ? `${s.zoomDivePortalTargets.length} zoom-dive` : null
    ].filter(Boolean).join(" \xB7 ");
    console.log(`  ${s.index + 1}. ${s.title}  [${extras}]`);
  }
};
var printHelp = () => {
  console.log(`Excalideck Headless CLI \u2014 Build, verify, and ship spatial decks without a browser

USAGE
  excalideck build <deck.md|deck.pptx>       Build .excalideck.json and/or standalone .html from Markdown, Mermaid, or PowerPoint
  excalideck import <deck.pptx> [options]    Convert PowerPoint (.pptx) slides, shapes, text, images & notes to Excalideck
  excalideck check <json|md|pptx>            Flag overlapping boxes, clipped text, out-of-frame elements & step gaps
  excalideck pr <url|patch|--git|--demo>     Generate a "Fly Through Any PR" spatial keynote with Zoom-Dive & Magic Move
  excalideck inspect <deck.excalideck.json>  Print slide order, transitions, build steps, portals & notes

COMMON OPTIONS
  -o, --out <path>           Output path (.excalideck.json or .html inferred from extension)
  --json-out <path>          Explicit .excalideck.json output path (combine with --html-out for both)
  --html-out <path>          Explicit standalone .html output path
  -f, --format <json|html|both>
  --title <string>           Deck title override
  -t, --theme <id>           sketch-light | midnight-ink | warm-paper | blueprint | chalkboard | swiss-mono
  --aspect <16:9|4:3>        Slide aspect ratio (default: 16:9)
  --animate <weight>         minimal (pop) | light | balanced | cinematic (full) | none (default: balanced)
  --style <style>            editorial-sketch | whiteboard | kinetic | calm
  --pacing <pacing>          click-beats | auto-cascade
  --layout <preset>          grid | strip | spiral | diagonal
  --check                    Run layout & clipping verification after build (exit 1 on errors)
  --strict                   Fail with exit code 1 on warnings as well as errors
  --json, --report-json      Emit machine-readable JSON report to stdout
  --git <range>              (pr) Read local diff via \`git diff <range>\` (e.g. main..HEAD)
  --demo                     (pr) Build the built-in 12-file PR spatial flight demo
`);
};
var main = async () => {
  installHeadlessTextMetrics();
  const parsed = parseCliArgs(process.argv.slice(2));
  if (parsed.flags.help || parsed.command === "help" || parsed.command === "--help" || parsed.command === "-h") {
    printHelp();
    return;
  }
  switch (parsed.command) {
    case "build":
      await runBuildCommand(parsed);
      break;
    case "import":
      await runImportPptxCommand(parsed);
      break;
    case "check":
      await runCheckCommand(parsed);
      break;
    case "pr":
      await runPRCommand(parsed);
      break;
    case "inspect":
      runInspectCommand(parsed);
      break;
    default:
      console.error(`Unknown command: ${parsed.command}
`);
      printHelp();
      process.exit(1);
  }
  process.exit(0);
};
main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
