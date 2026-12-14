'use client';
import React, { useEffect, useRef, useState } from 'react';
import './SampleRequestForm.css';
import { useGlobalState } from '../GlobalStateContext.js';
import { trackEvent } from '../../util/analytics';
import { useTranslation } from 'react-i18next';
import { sourceForForm } from '../../util/visit-source';
import { finishLabel } from '../../util/finishes';
import { thicknessText } from '../../util/quote-list';
import LangLink from '../LangLink';

// The "Request a free sample" window (stone page and Visualizer). Redesigned 2026-12-07 (owner):
// dark + gold like the quote page, with the stone's finishes to choose from (+ "Other finish"),
// WhatsApp, company, country, delivery address and notes. The finish goes to the company in
// English (finish names in the admin panel are English); the form shows it translated.
// finishes: the stone's finish names (English); productFinish: the one shown on the page.
// Since 2026-12-07 (owner) also the sample's size (the stone's own sizes in cm, "Slabs", or
// "Other size" to type one, like the quote list), thickness (typed in cm) and quantity in pieces
// (1-5: the samples are free); all three optional.
const OTHER = '__other';
const SLABS = 'Slabs';
const MAX_PIECES = 5;
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i;
const esc = (s) =>
  String(s || '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

const EMPTY = {
  name: '',
  email: '',
  whatsapp: '',
  company: '',
  country: '',
  address: '',
  notes: '',
};

export default function SampleRequestForm({
  isOpen,
  onClose,
  productName,
  productFinish,
  finishes = [],
  photo,
  sizes = [],
  slabs = false,
}) {
  const { globalState, loading } = useGlobalState();
  const { t } = useTranslation();
  const choices = finishes.length ? finishes : productFinish ? [productFinish] : [];
  const [finish, setFinish] = useState(productFinish || choices[0] || '');
  const [other, setOther] = useState(!choices.length);
  const sizeChoices = (sizes || []).map((x) => `${x} cm`);
  const hasSizes = sizeChoices.length > 0 || !!slabs;
  const [size, setSize] = useState('');
  const [sizeOther, setSizeOther] = useState(false);
  const [thickness, setThickness] = useState('');
  const [pieces, setPieces] = useState('1');
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('idle'); // idle | sending | sent | error
  const firstField = useRef(null);

  // a new stone or finish on the page: start from that finish
  useEffect(() => {
    if (!isOpen) return;
    setFinish(productFinish || choices[0] || '');
    setOther(!choices.length);
    setSize('');
    setSizeOther(false);
    setThickness('');
    setPieces('1');
    setState('idle');
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, productName, productFinish]);

  // Esc closes the form, like the site's other windows; the page behind doesn't scroll
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = before;
    };
  }, [isOpen, onClose]);

  // Pre-fill for logged-in customers
  useEffect(() => {
    if (!loading && globalState.isLoggedIn) {
      setForm((prev) => ({
        ...prev,
        name: prev.name || globalState.fullName || '',
        email: prev.email || globalState.email || '',
      }));
    }
  }, [globalState, loading]);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: '' }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = t('contactForm.errorRequired');
    if (!EMAIL_RE.test(form.email.trim())) next.email = t('contactForm.errorEmail');
    setErrors(next);
    if (Object.keys(next).length) return;
    const chosen = (finish || '').trim();
    const sizeSent = size.trim();
    const thickSent = thicknessText(thickness);
    const qty = Math.min(MAX_PIECES, Math.max(1, parseInt(pieces, 10) || 1));
    setState('sending');
    const line = (label, value) =>
      value ? `<li><strong>${label}:</strong> ${esc(value)}</li>` : '';
    fetch(`${process.env.NEXT_PUBLIC_BASE_API_URL}/api/send-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: `Sample Request from ${form.name.trim()}`,
        message: `
        <p>Requesting a sample for:</p>
        <ul>
          <li>Product: <strong>${esc(productName)}</strong></li>
          <li>Finish: <strong>${esc(chosen || '-')}</strong></li>
          ${sizeSent ? `<li>Size: <strong>${esc(sizeSent)}</strong></li>` : ''}
          ${thickSent ? `<li>Thickness: <strong>${esc(thickSent)}</strong></li>` : ''}
          <li>Quantity: <strong>${qty} piece${qty === 1 ? '' : 's'}</strong></li>
        </ul>
        <ul>
          ${line('WhatsApp', form.whatsapp.trim())}
          ${line('Company', form.company.trim())}
          ${line('Country', form.country.trim())}
          ${line('Address', form.address.trim())}
        </ul>
        ${form.notes.trim() ? `<p>${esc(form.notes.trim())}</p>` : ''}
      `,
        extraFields: '',
        // the same details as separate fields, for the admin panel's Enquiries inbox
        kind: 'sample',
        product: productName,
        finish: chosen,
        size: sizeSent,
        thickness: thickSent,
        quantity: String(qty),
        whatsapp: form.whatsapp.trim(),
        company: form.company.trim(),
        country: form.country.trim(),
        address: form.address.trim(),
        notes: form.notes.trim(),
        page: window.location.pathname,
        lang: document.documentElement.lang || '',
        source: sourceForForm(),
        // Spam trap: hidden field that only bots fill in
        website: e.target.elements.website?.value || '',
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          trackEvent('sample_request_sent', { product_name: productName, finish: chosen });
          setForm((f) => ({ ...EMPTY, name: f.name, email: f.email }));
          setState('sent');
        } else {
          setState('error');
        }
      })
      .catch(() => setState('error'));
  };

  if (!isOpen) return null;

  const field = (k, label, props = {}) => (
    <div className={`srf-field${props.wide ? ' is-wide' : ''}`}>
      <label htmlFor={`srf-${k}`}>
        {label}
        {props.required ? (
          <span aria-hidden="true"> *</span>
        ) : (
          <span className="srf-opt"> · {t('contactForm.optional')}</span>
        )}
      </label>
      {props.multiline ? (
        <textarea
          id={`srf-${k}`}
          rows={3}
          maxLength={1000}
          value={form[k]}
          onChange={set(k)}
          dir="auto"
          placeholder={props.placeholder}
        />
      ) : (
        <input
          id={`srf-${k}`}
          ref={props.inputRef}
          type={props.type || 'text'}
          value={form[k]}
          onChange={set(k)}
          maxLength={props.max || 120}
          autoComplete={props.autoComplete}
          inputMode={props.inputMode}
          dir={props.ltr ? 'ltr' : 'auto'}
          aria-invalid={!!errors[k]}
          aria-describedby={errors[k] ? `srf-${k}-err` : undefined}
        />
      )}
      {errors[k] && (
        <span className="srf-error" id={`srf-${k}-err`}>
          {errors[k]}
        </span>
      )}
    </div>
  );

  return (
    <div
      className="srf"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="srf-card" role="dialog" aria-modal="true" aria-labelledby="srf-title">
        <button
          type="button"
          className="srf-close"
          onClick={onClose}
          aria-label={t('sampleRequestForm.close')}
        >
          ×
        </button>

        {/* photo strip of stone samples (2026-12-07, owner) */}
        <div className="srf-banner" aria-hidden="true" />
        <div className="srf-head">
          {photo && <img src={photo} alt="" width="64" height="64" className="srf-photo" />}
          <div>
            <p className="srf-eyebrow">{t('sampleRequestForm.eyebrow')}</p>
            <h2 id="srf-title">{productName}</h2>
          </div>
        </div>

        {state === 'sent' ? (
          <div className="srf-done" role="status">
            <span className="srf-tick" aria-hidden="true">
              ✓
            </span>
            <h3>{t('sampleRequestForm.successTitle')}</h3>
            <p>{t('sampleRequestForm.successText')}</p>
            <button type="button" className="srf-btn" onClick={onClose}>
              {t('sampleRequestForm.close')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <p className="srf-intro">{t('sampleRequestForm.intro')}</p>
            {/* Spam trap: hidden from people, bots tend to fill it in */}
            <input
              type="text"
              name="website"
              className="sr-only"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              defaultValue=""
            />

            <div className="srf-grid">
              <div className="srf-field is-wide">
                <label htmlFor="srf-finish">{t('quote.finish')}</label>
                <div className="srf-finish">
                  {choices.length > 0 && (
                    <select
                      id={other ? undefined : 'srf-finish'}
                      aria-label={other ? t('quote.finish') : undefined}
                      value={other ? OTHER : finish}
                      onChange={(e) => {
                        if (e.target.value === OTHER) {
                          setOther(true);
                          setFinish('');
                        } else {
                          setOther(false);
                          setFinish(e.target.value);
                        }
                      }}
                    >
                      {choices.map((f) => (
                        <option key={f} value={f}>
                          {finishLabel(t, f)}
                        </option>
                      ))}
                      <option value={OTHER}>{t('quote.finishOther')}</option>
                    </select>
                  )}
                  {other && (
                    <input
                      id="srf-finish"
                      type="text"
                      value={finish}
                      maxLength={60}
                      dir="auto"
                      placeholder={t('quote.finishPlaceholder')}
                      onChange={(e) => setFinish(e.target.value)}
                    />
                  )}
                </div>
              </div>
              <div className="srf-sample">
                <div className="srf-field srf-size">
                  <label htmlFor="srf-size">
                    {t('quote.size')}
                    <span className="srf-opt"> · {t('contactForm.optional')}</span>
                  </label>
                  <div className="srf-finish">
                    {hasSizes && (
                      <select
                        id={sizeOther ? undefined : 'srf-size'}
                        aria-label={sizeOther ? t('quote.size') : undefined}
                        value={sizeOther ? OTHER : size}
                        onChange={(e) => {
                          const v = e.target.value;
                          setSizeOther(v === OTHER);
                          setSize(v === OTHER ? '' : v);
                        }}
                      >
                        <option value="">{t('quote.sizeChoose')}</option>
                        {sizeChoices.map((c) => (
                          <option key={c} value={c}>
                            {/* kept left to right on the Arabic page */}
                            {`\u2066${c}\u2069`}
                          </option>
                        ))}
                        {slabs && <option value={SLABS}>{t('productDetails.form_slabs')}</option>}
                        <option value={OTHER}>{t('quote.sizeOther')}</option>
                      </select>
                    )}
                    {(!hasSizes || sizeOther) && (
                      <input
                        id="srf-size"
                        type="text"
                        value={size}
                        maxLength={60}
                        dir="auto"
                        placeholder={t('quote.sizePlaceholder')}
                        onChange={(e) => setSize(e.target.value)}
                      />
                    )}
                  </div>
                </div>
                <div className="srf-field">
                  <label htmlFor="srf-thickness">
                    {t('quote.thickness')}
                    <span className="srf-opt"> · {t('contactForm.optional')}</span>
                  </label>
                  <div className="srf-unit" dir="ltr">
                    <input
                      id="srf-thickness"
                      type="text"
                      inputMode="decimal"
                      dir="ltr"
                      value={thickness}
                      maxLength={10}
                      placeholder={t('quote.thicknessPlaceholder')}
                      onChange={(e) => setThickness(e.target.value)}
                    />
                    <span aria-hidden="true">cm</span>
                  </div>
                </div>
                <div className="srf-field">
                  <label htmlFor="srf-pieces">
                    {t('quote.quantity')}
                    <span className="srf-opt"> · {t('sampleRequestForm.piecesMax')}</span>
                  </label>
                  <div className="srf-unit" dir="ltr">
                    <input
                      id="srf-pieces"
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={pieces}
                      maxLength={1}
                      onChange={(e) => {
                        const d = e.target.value.replace(/\D/g, '').slice(-1);
                        setPieces(d === '' ? '' : String(Math.min(MAX_PIECES, Math.max(1, +d))));
                      }}
                      onBlur={() => {
                        if (!pieces) setPieces('1');
                      }}
                    />
                    <span aria-hidden="true">{t('sampleRequestForm.pieces')}</span>
                  </div>
                </div>
              </div>
              {field('name', t('contactForm.fullName'), {
                required: true,
                autoComplete: 'name',
                inputRef: firstField,
                max: 100,
              })}
              {field('email', t('contactForm.email'), {
                required: true,
                type: 'email',
                autoComplete: 'email',
                ltr: true,
                max: 254,
              })}
              {field('whatsapp', t('contactForm.whatsapp'), {
                type: 'tel',
                autoComplete: 'tel',
                inputMode: 'tel',
                ltr: true,
                max: 40,
              })}
              {field('company', t('contactForm.companyProject'), { autoComplete: 'organization' })}
              {field('country', t('contactForm.country'), {
                autoComplete: 'country-name',
                max: 80,
              })}
              {field('address', t('sampleRequestForm.address'), {
                autoComplete: 'street-address',
                max: 300,
              })}
              {field('notes', t('sampleRequestForm.notes'), {
                wide: true,
                multiline: true,
                placeholder: t('sampleRequestForm.notesPlaceholder'),
              })}
            </div>

            {state === 'error' && (
              <p className="srf-alert" role="alert">
                {t('sampleRequestForm.errorGeneric')}
              </p>
            )}

            <button type="submit" className="srf-btn" disabled={state === 'sending'}>
              {state === 'sending' ? (
                <>
                  <span className="srf-spinner" aria-hidden="true" />
                  {t('contactForm.sending')}
                </>
              ) : (
                t('sampleRequestForm.submit')
              )}
            </button>
            <p className="srf-privacy">
              {t('contactForm.privacyNote')}{' '}
              <LangLink href="/privacy">{t('footer.privacy')}</LangLink>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
