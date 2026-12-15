import React, { useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Play, Music, ExternalLink, ShoppingBag, Download } from 'lucide-react';
import releasesData from '../data/releases.json';
import { AudioContext } from '../context/AudioContext';
import { openCheckout } from '../utils/lemon';

const SPOTIFY = 'https://open.spotify.com/artist/6I1CYhPF8JMoaCh2zIeGe3';
const APPLE = 'https://music.apple.com/gr/artist/black-vybez/1510069891';
const YOUTUBE = 'https://www.youtube.com/@BlackVybezwiththeflow';
const BUY = 'https://blackvybez.lemonsqueezy.com';
const BUNDLE_TIP = 'MP3 (κανονική έκδοση) + Slowed & Reverb + Sped Up εκδόσεις.';

function ReleasePost() {
  const { slug } = useParams();
  const { playTrack } = useContext(AudioContext);
  const allReleases = [...(releasesData.releases || []), ...(releasesData.upcoming || [])];
  const item = allReleases.find((r) => r.slug === slug);

  if (!item) {
    return (
      <div className="container" style={{ paddingTop: '160px', paddingBottom: '160px', textAlign: 'center' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.4rem' }}>Η κυκλοφορία δεν βρέθηκε</h1>
        <Link to="/releases" className="hm-more" style={{ display: 'inline-block', marginTop: 18 }}>← Πίσω στον κατάλογο</Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: '130px', paddingBottom: '110px' }}>
      <div style={{ maxWidth: '480px', margin: '0 auto' }}>
        <Link to="/releases" className="hm-more" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 40 }}>
          <ArrowLeft size={14} /> Catalog
        </Link>

        <div>
          {/* Cover */}
          <img src={item.cover} alt={item.title} style={{ width: '100%', borderRadius: 'var(--radius)', border: '1px solid var(--border-strong)', boxShadow: 'var(--shadow-print)' }} />

          {/* Title & Details */}
          <div style={{ marginTop: 30 }}>
            <div style={{ display: 'flex', gap: 14, alignItems: 'baseline', fontFamily: 'var(--font-mono)', fontSize: '.8rem', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: 16 }}>
              <span>{item.type}</span>
              <span style={{ color: 'var(--accent)' }}>· {item.tag}</span>
              {item.date && <span>· {new Date(item.date).getFullYear()}</span>}
            </div>

            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem,6vw,3.2rem)', lineHeight: 0.95, letterSpacing: '-.02em', margin: item.artists ? '0 0 8px' : '0 0 20px' }}>{item.title}</h1>
            {item.artists && <p style={{ fontFamily: 'var(--font-mono)', fontSize: '.85rem', color: 'var(--text-dim)', margin: '0 0 20px' }}>{item.artists}</p>}

            <p style={{ color: 'var(--text)', fontSize: '1.1rem', lineHeight: 1.6, marginBottom: 0 }}>{item.description}</p>

            {item.lyrics && (
              <div style={{ marginTop: 30, borderTop: '1px solid var(--border)', paddingTop: 24 }}>
                <h3 style={{ fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '.1em', fontSize: '.9rem', color: 'var(--text-dim)', marginBottom: 20 }}>Στίχοι / Σημειώσεις</h3>
                <div style={{ whiteSpace: 'pre-wrap', color: 'var(--text)', lineHeight: 1.8, fontSize: '1.05rem', fontStyle: 'italic' }}>
                  {item.lyrics}
                </div>
              </div>
            )}
          </div>

          {/* Links */}
          <div style={{ marginTop: 30, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {item.comingSoon && item.presave ? (
              <>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '.8rem', letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--accent)', textAlign: 'center' }}>
                  Βγαίνει {new Date(item.date).toLocaleDateString('el-GR', { weekday: 'long', day: 'numeric', month: 'long' })}
                </div>
                <a href={item.presave} target="_blank" rel="noreferrer" data-track={`presave:${item.slug}`} style={{ textDecoration: 'none' }}>
                  <button className="btn-primary" style={{ width: '100%', justifyContent: 'center' }}><Music size={16} style={{ marginRight: 8 }} /> Pre-save</button>
                </a>
                {item.youtube && (
                  <a href={item.youtube} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                    <button className="btn-outline" style={{ width: '100%', justifyContent: 'center' }}><ExternalLink size={16} style={{ marginRight: 8 }} /> YouTube</button>
                  </a>
                )}
              </>
            ) : item.comingSoon ? (
                 <div style={{ fontFamily: 'var(--font-mono)', fontSize: '.8rem', letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--text-dim)', border: '1px dashed var(--border-strong)', borderRadius: 'var(--radius-sm)', padding: '16px', textAlign: 'center' }}>
                   Coming soon
                 </div>
              ) : (
                <>
                  {item.localAudio ? (
                    <>
                      <button className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => playTrack({ title: item.title, cover: item.cover, audioSrc: item.audioSrc, artist: 'Black Vybez' })}>
                        <Play size={16} style={{ marginRight: 8 }} /> Άκουσέ το
                      </button>
                      {item.noStreaming && item.presave && (
                        <a href={item.presave} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                          <button className="btn-outline" style={{ width: '100%', justifyContent: 'center' }}><Music size={16} style={{ marginRight: 8 }} /> Pre-save</button>
                        </a>
                      )}
                      {!item.noStreaming && (
                        <>
                          <a href={item.spotify || SPOTIFY} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                            <button className="btn-outline" style={{ width: '100%', justifyContent: 'center' }}><Play size={16} style={{ marginRight: 8 }} /> Spotify</button>
                          </a>
                          <a href={item.apple || APPLE} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                            <button className="btn-outline" style={{ width: '100%', justifyContent: 'center' }}><Music size={16} style={{ marginRight: 8 }} /> Apple Music</button>
                          </a>
                        </>
                      )}
                      <a href={item.youtube || YOUTUBE} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                        <button className="btn-outline" style={{ width: '100%', justifyContent: 'center' }}><ExternalLink size={16} style={{ marginRight: 8 }} /> YouTube</button>
                      </a>
                      {item.downloadSrc && (
                        <a href={item.freeLink || item.downloadSrc} {...(item.freeLink ? { target: '_blank', rel: 'noreferrer' } : { download: `${item.title}.mp3` })} style={{ textDecoration: 'none' }}>
                          <button className="btn-outline" style={{ width: '100%', justifyContent: 'center' }}>
                            <Download size={16} style={{ marginRight: 8 }} /> Δωρεάν λήψη MP3
                          </button>
                        </a>
                      )}
                      {item.acapella && (
                        <a href={item.acapella} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                          <button className="btn-outline" style={{ width: '100%', justifyContent: 'center' }}>
                            <Download size={16} style={{ marginRight: 8 }} /> Δωρεάν Acapella
                          </button>
                        </a>
                      )}
                    </>
                  ) : (
                    <>
                      {!item.noSpotify && (
                        <a href={item.spotify || SPOTIFY} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                          <button className="btn-primary" style={{ width: '100%', justifyContent: 'center' }}><Play size={16} style={{ marginRight: 8 }} /> Άκου στο Spotify</button>
                        </a>
                      )}
                      <a href={item.apple || APPLE} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                        <button className="btn-outline" style={{ width: '100%', justifyContent: 'center' }}><Music size={16} style={{ marginRight: 8 }} /> Apple Music</button>
                      </a>
                      <a href={item.youtube || YOUTUBE} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                        <button className="btn-outline" style={{ width: '100%', justifyContent: 'center' }}><ExternalLink size={16} style={{ marginRight: 8 }} /> YouTube</button>
                      </a>
                    </>
                  )}
                  <a href={item.buy || BUY} onClick={(e) => openCheckout(e, item.buy || BUY)} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                    <button className="btn-primary tip" data-tip={BUNDLE_TIP} style={{ width: '100%', justifyContent: 'center', background: 'var(--accent)', color: 'var(--bg)', marginTop: 12 }}>
                      <ShoppingBag size={16} style={{ marginRight: 8 }} /> Αγορά{item.price ? ` (${item.price})` : ''}
                    </button>
                  </a>
                </>
              )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReleasePost;
