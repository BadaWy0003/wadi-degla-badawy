'use client';
// A round "share" button (2026-12-08, owner): copies the page's link and shows "Link copied",
// or opens the phone's share sheet. Used on the stone page's main photo; the products list has
// the same look on each card (CardShare in Products/Products.js).
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckIcon, ShareIcon } from './icons';
import './ShareButton.css';

export default function ShareButton({ title, className = '' }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const share = async () => {
    // the page's own address, without ?finish=… or #…
    const url = `${window.location.origin}${window.location.pathname}`;
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // the visitor closed the share sheet, or the browser refused the clipboard
    }
  };
  return (
    <button
      type="button"
      className={`wd-share${copied ? ' is-copied' : ''} ${className}`.trim()}
      onClick={share}
      aria-label={`${t('visualizer.share')}: ${title}`}
      title={copied ? t('visualizer.linkCopied') : t('visualizer.share')}
    >
      {copied ? <CheckIcon /> : <ShareIcon />}
      {copied && (
        <span className="wd-share-tip" role="status">
          {t('visualizer.linkCopied')}
        </span>
      )}
    </button>
  );
}
