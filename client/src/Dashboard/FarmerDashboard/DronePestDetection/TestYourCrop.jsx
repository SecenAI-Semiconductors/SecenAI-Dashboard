import { useEffect, useState } from 'react'
import api from '../../../services/api'
import { CURE_LINKS } from './cureLinks'

const MAX_UPLOAD_MB = 5
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const TEST_TYPES = [
  { id: 'disease', label: 'Disease' },
  { id: 'nutrient', label: 'Nutrient' },
]

const formatPercent = (confidence) => `${(confidence * 100).toFixed(1)}%`

/* ═══════════════════════════════════════════════════════════════════
   TEST YOUR CROP — farmer uploads a chilli leaf, gets a model prediction
   ═══════════════════════════════════════════════════════════════════ */
export function TestYourCrop() {
  const [testType, setTestType] = useState('disease')
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  // Free the old preview URL whenever it changes, and on unmount
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const handleTypeChange = (id) => {
    setTestType(id)
    setResult(null)   // a result belongs to the model that produced it
    setError('')
  }

  const handleFileChange = (e) => {
    const picked = e.target.files?.[0]
    setResult(null)
    setError('')
    setFile(null)
    setPreviewUrl('')
    if (!picked) return

    if (!ALLOWED_TYPES.includes(picked.type)) {
      setError('Please choose a JPEG, PNG or WEBP image.')
      return
    }
    if (picked.size > MAX_UPLOAD_MB * 1024 * 1024) {
      setError(`Image is larger than ${MAX_UPLOAD_MB} MB.`)
      return
    }
    setFile(picked)
    setPreviewUrl(URL.createObjectURL(picked))
  }

  const handleAnalyse = async () => {
    if (!file || loading) return
    setLoading(true)
    setError('')
    setResult(null)

    const form = new FormData()
    form.append('type', testType)
    form.append('image', file)

    try {
      // multipart header stops axios from turning FormData into JSON;
      // the browser adds the boundary itself
      const res = await api.post('/api/crop-test/predict', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setResult(res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reach the server. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const isHealthy = result?.type === 'disease' && result?.prediction === 'Healthy'
  const tone = isHealthy ? 'healthy' : 'issue'
  const cureLink = result ? CURE_LINKS[result.prediction] : ''

  return (
    <main className="pest-analysis-content crop-test" id="test-your-crop">
      <section className="pest-section crop-test-panel">
        <div className="pest-section-title-wrap crop-test-heading">
          <h2 className="pest-section-title">Test Your Crop</h2>
          <span className="crop-test-crop">Crop: Chilli</span>
        </div>

        <p className="crop-test-note" role="note">Testing only. Results may be wrong.</p>

        {/* ── Controls: one row across both columns ── */}
        <div className="crop-test-controls">
        {/* ── Test type ── */}
        <div className="crop-test-row">
          <span className="crop-test-label">Test for</span>
          <div className="crop-test-choice" role="radiogroup" aria-label="Test type">
            {TEST_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={testType === t.id}
                className={`crop-test-choice-btn ${testType === t.id ? 'crop-test-choice-btn--active' : ''}`}
                onClick={() => handleTypeChange(t.id)}
                disabled={loading}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Upload ── */}
        <div className="crop-test-row">
          <label className="crop-test-label" htmlFor="crop-test-file">Leaf image</label>
          <input
            id="crop-test-file"
            type="file"
            accept={ALLOWED_TYPES.join(',')}
            onChange={handleFileChange}
            disabled={loading}
          />
        </div>
        </div>

        {testType === 'nutrient' && (
          <p className="crop-test-note">Use only on leaves showing deficiency signs.</p>
        )}

        <div className={`crop-test-layout ${result ? 'crop-test-layout--has-result' : ''}`}>
        {/* ════ Left: uploaded photo ════ */}
        <div className="crop-test-input">
        {previewUrl ? (
          <div className="crop-test-preview">
            <img src={previewUrl} alt="Uploaded leaf" className="crop-test-image" />
          </div>
        ) : (
          <div className="crop-test-placeholder">Your leaf photo will appear here.</div>
        )}

        <button
          type="button"
          className="crop-test-analyse"
          onClick={handleAnalyse}
          disabled={!file || loading}
        >
          {loading ? 'Analysing…' : 'Analyse'}
        </button>

        {error && <p className="crop-test-error" role="alert">{error}</p>}
        </div>

        {/* ════ Right: result ════ */}
        <div className="crop-test-output" aria-live="polite">
        {!result && (
          <div className={`crop-test-placeholder ${loading ? '' : 'crop-test-placeholder--idle'}`}>
            {loading
              ? 'Analysing the leaf…'
              : 'Click Analyse. The result will appear here.'}
          </div>
        )}

        {/* ── Result image with label overlaid (CSS only, image not modified) ── */}
        {result && previewUrl && (
          <div className="crop-test-preview">
            <img src={previewUrl} alt={`Analysed leaf: ${result.prediction}`} className="crop-test-image" />
            <span className={`crop-test-overlay crop-test-overlay--${tone}`}>
              {result.prediction} {formatPercent(result.confidence)}
            </span>
          </div>
        )}

        {/* ── Result ── */}
        {result && (
          <div className="crop-test-result">
            <div className="crop-test-result-head">
              <h3 className="crop-test-prediction">{result.prediction}</h3>
              <span className={`crop-test-badge crop-test-badge--${tone}`}>
                {isHealthy ? 'Healthy' : result.type === 'nutrient' ? 'Deficiency detected' : 'Issue detected'}
              </span>
            </div>
            <p className="crop-test-confidence">Confidence: {formatPercent(result.confidence)}</p>

            <ul className="crop-test-scores">
              {Object.entries(result.all_scores).map(([name, score]) => (
                <li key={name} className={name === result.prediction ? 'crop-test-score--top' : ''}>
                  <span>{name}</span>
                  <span>{formatPercent(score)}</span>
                </li>
              ))}
            </ul>

            {cureLink && (
              <a
                className="crop-test-cure"
                href={cureLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                View cure / advice
              </a>
            )}
          </div>
        )}
        </div>
        </div>

      </section>
    </main>
  )
}
