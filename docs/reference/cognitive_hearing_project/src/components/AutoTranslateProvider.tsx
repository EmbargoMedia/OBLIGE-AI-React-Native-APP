import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Language } from '../types';
import { LOCALES } from '../utils/localize';
import {
  addTranslationUpdateListener,
  getCachedTranslation,
  needsTranslation,
  translateBatch,
  translateText,
} from '../lib/autoTranslate';

interface AutoTranslateContextValue {
  language: Language;
  translate: (text: string) => Promise<string>;
  translateMany: (texts: string[]) => Promise<string[]>;
}

const AutoTranslateContext = createContext<AutoTranslateContextValue>({
  language: 'en',
  translate: (text) => Promise.resolve(text),
  translateMany: (texts) => Promise.resolve(texts),
});

export function useAutoTranslate(): AutoTranslateContextValue {
  return useContext(AutoTranslateContext);
}

interface TextNodeMeta {
  source: string;
  applied: string;
  lang: Language;
}

interface AttrMeta {
  source: string;
  applied: string;
  lang: Language;
}

const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label', 'alt'] as const;

const SKIPPED_TAG_NAMES = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'CODE',
  'PRE',
  'TEXTAREA',
  'SVG',
  'PATH',
  'DEFS',
  'CLIPPATH',
  'LINEARGRADIENT',
]);

function isExcludedElement(el: Element | null): boolean {
  if (!el) return true;
  if (SKIPPED_TAG_NAMES.has(el.tagName)) return true;
  if (el.closest('[data-no-translate="true"], .notranslate, script, style, noscript, code, pre')) {
    return true;
  }
  // Skip Google Maps internal vector legal attributions (keep custom purple clinic pins!)
  if (el.closest('.gm-style-cc, .gmnoprint a')) {
    return true;
  }
  return false;
}

interface AutoTranslateProviderProps {
  language: Language;
  children: React.ReactNode;
}

export const AutoTranslateProvider: React.FC<AutoTranslateProviderProps> = ({
  language,
  children,
}) => {
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const activeLangRef = useRef<Language>(language);
  activeLangRef.current = language;

  const textMetaMapRef = useRef(new WeakMap<Text, TextNodeMeta>());
  const attrMetaMapRef = useRef(new WeakMap<Element, Map<string, AttrMeta>>());

  // Synchronize <html lang="..."> for native font shaping, CJK glyph variants, and screen readers
  useLayoutEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = LOCALES[language] || language;
    }
  }, [language]);

  useLayoutEffect(() => {
    if (typeof document === 'undefined' || !document.body) return;

    const textMetaMap = textMetaMapRef.current;
    const attrMetaMap = attrMetaMapRef.current;
    const pendingPromises: Promise<unknown>[] = [];

    const processTextNode = (node: Text, targetLang: Language): void => {
      const parent = node.parentElement;
      if (!parent || isExcludedElement(parent)) return;

      const currentData = node.data;
      if (!currentData || !currentData.trim()) return;

      const existing = textMetaMap.get(node);
      let source: string;

      if (!existing) {
        source = currentData;
      } else if (currentData !== existing.applied) {
        source = currentData;
      } else {
        source = existing.source;
      }

      const wsMatch = source.match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!wsMatch) return;
      const [, leadingWs, core, trailingWs] = wsMatch;
      if (!core) return;

      if (!needsTranslation(core, targetLang)) {
        const cleanSame = getCachedTranslation(core, targetLang) ?? core;
        const targetStr = `${leadingWs}${cleanSame}${trailingWs}`;
        if (node.data !== targetStr) {
          node.data = targetStr;
        }
        textMetaMap.set(node, {
          source,
          applied: targetStr,
          lang: targetLang,
        });
        return;
      }

      const syncHit = getCachedTranslation(core, targetLang);
      if (syncHit !== null) {
        const nextStr = `${leadingWs}${syncHit}${trailingWs}`;
        if (node.data !== nextStr) {
          node.data = nextStr;
        }
        textMetaMap.set(node, {
          source,
          applied: nextStr,
          lang: targetLang,
        });
        return;
      }

      // Record baseline before async fetch so we know what currentData was when queued
      const expectedBeforeAsync = node.data;
      textMetaMap.set(node, {
        source,
        applied: expectedBeforeAsync,
        lang: targetLang,
      });

      const p = translateText(core, targetLang).then((translatedCore) => {
        if (activeLangRef.current !== targetLang) return;
        if (!node.isConnected) return;
        const latestMeta = textMetaMap.get(node);
        if (latestMeta && node.data !== latestMeta.applied && node.data !== source) {
          processTextNode(node, activeLangRef.current);
          return;
        }

        const isUntranslated = targetLang !== 'en' && translatedCore === core && /[a-zA-Z]{3,}/.test(core);
        if (!isUntranslated) {
          const nextStr = `${leadingWs}${translatedCore}${trailingWs}`;
          textMetaMap.set(node, {
            source,
            applied: nextStr,
            lang: targetLang,
          });
          if (node.data !== nextStr) {
            node.data = nextStr;
          }
        }
      });
      pendingPromises.push(p);
    };

    const processElementAttributes = (el: Element, targetLang: Language): void => {
      if (isExcludedElement(el)) return;

      let elMap = attrMetaMap.get(el);
      for (const attr of TRANSLATABLE_ATTRS) {
        const currentVal = el.getAttribute(attr);
        if (!currentVal || !currentVal.trim()) continue;

        if (!elMap) {
          elMap = new Map<string, AttrMeta>();
          attrMetaMap.set(el, elMap);
        }

        const existing = elMap.get(attr);
        let source: string;
        if (!existing) {
          source = currentVal;
        } else if (currentVal !== existing.applied) {
          source = currentVal;
        } else {
          source = existing.source;
        }

        const wsMatch = source.match(/^(\s*)([\s\S]*?)(\s*)$/);
        if (!wsMatch) continue;
        const [, leadingWs, core, trailingWs] = wsMatch;
        if (!core) continue;

        if (!needsTranslation(core, targetLang)) {
          const cleanSame = getCachedTranslation(core, targetLang) ?? core;
          const targetVal = `${leadingWs}${cleanSame}${trailingWs}`;
          elMap.set(attr, { source, applied: targetVal, lang: targetLang });
          if (el.getAttribute(attr) !== targetVal) {
            el.setAttribute(attr, targetVal);
          }
          continue;
        }

        const syncHit = getCachedTranslation(core, targetLang);
        if (syncHit !== null) {
          const nextVal = `${leadingWs}${syncHit}${trailingWs}`;
          elMap.set(attr, { source, applied: nextVal, lang: targetLang });
          if (el.getAttribute(attr) !== nextVal) {
            el.setAttribute(attr, nextVal);
          }
          continue;
        }

        const expectedBeforeAsync = currentVal;
        elMap.set(attr, { source, applied: expectedBeforeAsync, lang: targetLang });

        const p = translateText(core, targetLang).then((translatedCore) => {
          if (activeLangRef.current !== targetLang) return;
          if (!el.isConnected) return;
          const mapNow = attrMetaMap.get(el);
          const metaNow = mapNow?.get(attr);
          const liveAttr = el.getAttribute(attr);
          if (metaNow && liveAttr !== metaNow.applied && liveAttr !== source) {
            processElementAttributes(el, activeLangRef.current);
            return;
          }

          const nextVal = `${leadingWs}${translatedCore}${trailingWs}`;
          mapNow?.set(attr, { source, applied: nextVal, lang: targetLang });
          if (el.getAttribute(attr) !== nextVal) {
            el.setAttribute(attr, nextVal);
          }
        });
        pendingPromises.push(p);
      }
    };

    const scanSubtree = (root: Node, targetLang: Language): void => {
      if (root.nodeType === Node.TEXT_NODE) {
        processTextNode(root as Text, targetLang);
        return;
      }

      if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) {
        return;
      }

      if (root.nodeType === Node.ELEMENT_NODE) {
        const rootEl = root as Element;
        if (isExcludedElement(rootEl)) return;
        processElementAttributes(rootEl, targetLang);

        const attrCandidates = rootEl.querySelectorAll(
          '[placeholder],[title],[aria-label],[alt]'
        );
        attrCandidates.forEach((candidate) => processElementAttributes(candidate, targetLang));
      }

      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let curNode = walker.nextNode();
      while (curNode) {
        processTextNode(curNode as Text, targetLang);
        curNode = walker.nextNode();
      }
    };

    // Initial full-document pass for current language (covers #root and any active portals)
    scanSubtree(document.body, language);

    if (pendingPromises.length > 0 && language !== 'en') {
      setIsTranslating(true);
      const safetyTimer = setTimeout(() => {
        setIsTranslating(false);
      }, 2000);

      Promise.all(pendingPromises).finally(() => {
        clearTimeout(safetyTimer);
        if (activeLangRef.current === language) {
          setIsTranslating(false);
        }
      });
    } else {
      setIsTranslating(false);
    }

    // Observe all future DOM additions, dynamic state text updates, portals, and attributes
    const pendingRoots = new Set<Node>();
    let rafScheduled = false;

    const flushPendingNodes = () => {
      rafScheduled = false;
      const curLang = activeLangRef.current;
      const nodes = Array.from(pendingRoots);
      pendingRoots.clear();
      for (const n of nodes) {
        if (n.isConnected) {
          scanSubtree(n, curLang);
        }
      }
    };

    const observer = new MutationObserver((mutations) => {
      const curLang = activeLangRef.current;
      for (const m of mutations) {
        if (m.type === 'characterData') {
          const tNode = m.target as Text;
          const meta = textMetaMap.get(tNode);
          if (meta && tNode.data === meta.applied && meta.lang === curLang) {
            // Ignore self-triggered translation write
            continue;
          }
          pendingRoots.add(tNode);
        } else if (m.type === 'attributes') {
          const el = m.target as Element;
          const attrName = m.attributeName;
          if (attrName) {
            const meta = attrMetaMap.get(el)?.get(attrName);
            if (meta && el.getAttribute(attrName) === meta.applied && meta.lang === curLang) {
              continue;
            }
          }
          pendingRoots.add(el);
        } else if (m.type === 'childList') {
          m.addedNodes.forEach((added) => {
            if (added.nodeType === Node.TEXT_NODE || added.nodeType === Node.ELEMENT_NODE) {
              pendingRoots.add(added);
            }
          });
        }
      }

      if (pendingRoots.size > 0 && !rafScheduled) {
        rafScheduled = true;
        queueMicrotask(flushPendingNodes);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...TRANSLATABLE_ATTRS],
    });

    return () => {
      observer.disconnect();
    };
  }, [language]);

  const contextValue = React.useMemo<AutoTranslateContextValue>(
    () => ({
      language,
      translate: (text: string) => translateText(text, language),
      translateMany: (texts: string[]) => translateBatch(texts, language),
    }),
    [language]
  );

  return (
    <AutoTranslateContext.Provider value={contextValue}>
      {isTranslating && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 h-0.5 z-99999 bg-linear-to-r from-purple-500 via-indigo-400 to-purple-600 animate-pulse pointer-events-none"
        />
      )}
      {children}
    </AutoTranslateContext.Provider>
  );
};

