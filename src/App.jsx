
import { useState, useEffect, useCallback } from "react";

const API_BASE = "http://localhost:8080/api/v1/weather";

// Available cities (matches our backend's CITY_COORDS map)
const CITIES = [
  "Delhi", "Mumbai", "Bangalore",
  "London", "New York", "Tokyo", "Paris", "Sydney"
];

// Weekday names for formatting dates
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];


function formatDate(dateArr) {
  if (!dateArr) return "";
  const [year, month, day] = dateArr;
  const d = new Date(year, month - 1, day);       // month is 1-indexed from Java
  return `${DAYS[d.getDay()]}, ${day} ${MONTHS[month - 1]}`;
}


function getTempColor(temp) {
  if (temp >= 40) return "#FF4500";       // extreme heat
  if (temp >= 35) return "#FF6B2B";
  if (temp >= 30) return "#FF9500";
  if (temp >= 25) return "#FFB800";
  if (temp >= 20) return "#4CAF50";
  if (temp >= 10) return "#2196F3";
  return "#1565C0";                        // cold
}

/**
 * Map UV index to a human-readable label + color.
 */
function getUVLabel(uv) {
  if (uv <= 2)  return { label: "Low",       color: "#4CAF50" };
  if (uv <= 5)  return { label: "Moderate",  color: "#FFB800" };
  if (uv <= 7)  return { label: "High",      color: "#FF9500" };
  if (uv <= 10) return { label: "Very High", color: "#FF4500" };
  return        { label: "Extreme",          color: "#9C27B0" };
}

/**
 * Render a horizontal bar (like a progress bar).
 * Used for humidity, chance of rain, UV index.
 */
function Bar({ value, max = 100, color }) {
  return (
    <div style={{
      height: 6,
      background: "rgba(255,255,255,0.15)",
      borderRadius: 3,
      overflow: "hidden",
      marginTop: 4
    }}>
      <div style={{
        width: `${Math.min((value / max) * 100, 100)}%`,
        height: "100%",
        background: color,
        borderRadius: 3,
        transition: "width 0.8s ease"     // animate when value changes
      }} />
    </div>
  );
}


function useWeather(city, days) {
  
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);

  
  const fetchWeather = useCallback(async () => {
    if (!city) return;

    setLoading(true);
    setError(null);

    try {
      
      const url = `${API_BASE}/${encodeURIComponent(city)}?days=${days}`;
      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        }
      });

      
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || `HTTP ${response.status}`);
      }

      const json = await response.json();
      setData(json);
    } catch (err) {
      
      if (err.name === "TypeError") {
        setError("Cannot connect to server. Is Spring Boot running on port 8080?");
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);   // always stop loading, success or error
    }
  }, [city, days]);

  
  useEffect(() => {
    fetchWeather();
  }, [fetchWeather]);

  return { data, loading, error, refetch: fetchWeather };
}



/** Spinner shown during loading */
function Spinner() {
  return (
    <div style={{ textAlign: "center", padding: "60px 0" }}>
      <div style={{
        display: "inline-block",
        width: 48, height: 48,
        border: "4px solid rgba(255,255,255,0.2)",
        borderTopColor: "#fff",
        borderRadius: "50%",
        animation: "spin 0.8s linear infinite"
      }} />
      <p style={{ color: "rgba(255,255,255,0.7)", marginTop: 16, fontSize: 14 }}>
        Fetching weather data...
      </p>
    </div>
  );
}

/** Error card */
function ErrorCard({ message, onRetry }) {
  return (
    <div style={{
      background: "rgba(255,80,80,0.15)",
      border: "1px solid rgba(255,80,80,0.4)",
      borderRadius: 16,
      padding: "24px 28px",
      textAlign: "center",
      maxWidth: 480,
      margin: "40px auto"
    }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
      <p style={{ color: "#ff8080", marginBottom: 16, lineHeight: 1.5 }}>{message}</p>
      <button onClick={onRetry} style={{
        background: "rgba(255,255,255,0.15)",
        border: "1px solid rgba(255,255,255,0.3)",
        color: "#fff",
        padding: "8px 24px",
        borderRadius: 8,
        cursor: "pointer",
        fontSize: 14
      }}>
        Try Again
      </button>
    </div>
  );
}

/** Today's hero card — big temp display */
function CurrentWeather({ data }) {
  const tempColor = getTempColor(data.current_temp ?? data.currentTemp);
  const temp = data.current_temp ?? data.currentTemp;
  const condition = data.current_condition ?? data.currentCondition;
  const icon = data.current_icon ?? data.currentIcon;

  return (
    <div style={{
      background: "rgba(255,255,255,0.08)",
      backdropFilter: "blur(20px)",
      borderRadius: 24,
      padding: "36px 40px",
      marginBottom: 24,
      border: "1px solid rgba(255,255,255,0.12)",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 24
    }}>
      <div>
        <p style={{ color: "rgba(255,255,255,0.6)", fontSize: 14, marginBottom: 4 }}>
          {data.city}, {data.country} · {data.timezone}
        </p>
        <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, marginBottom: 16 }}>
          📍 {data.latitude?.toFixed(2)}°, {data.longitude?.toFixed(2)}°
        </p>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
          <span style={{
            fontSize: 80,
            fontWeight: 200,
            color: tempColor,
            lineHeight: 1,
            fontFamily: "'Courier New', monospace",
            letterSpacing: -4
          }}>
            {Math.round(temp)}
          </span>
          <span style={{ fontSize: 32, color: "rgba(255,255,255,0.5)", marginTop: 12 }}>°C</span>
        </div>
        <p style={{ color: "rgba(255,255,255,0.8)", fontSize: 18, marginTop: 8 }}>
          {icon} {condition}
        </p>
      </div>

      {/* Today's quick stats */}
      {data.forecast && data.forecast[0] && (
        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "12px 32px",
          minWidth: 200
        }}>
          {[
            { label: "Humidity",   value: `${data.forecast[0].humidity}%`,               icon: "💧" },
            { label: "Wind",       value: `${Math.round(data.forecast[0].wind_speed ?? data.forecast[0].windSpeed)} km/h`, icon: "💨" },
            { label: "Rain",       value: `${data.forecast[0].chance_of_rain ?? data.forecast[0].chanceOfRain}%`,         icon: "🌧️" },
            { label: "UV Index",   value: getUVLabel(data.forecast[0].uv_index ?? data.forecast[0].uvIndex).label,        icon: "☀️" },
            { label: "High",       value: `${Math.round(data.forecast[0].temp_max ?? data.forecast[0].tempMax)}°C`,       icon: "🔺" },
            { label: "Low",        value: `${Math.round(data.forecast[0].temp_min ?? data.forecast[0].tempMin)}°C`,       icon: "🔻" },
          ].map(({ label, value, icon }) => (
            <div key={label}>
              <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 11, textTransform: "uppercase", letterSpacing: 1 }}>
                {icon} {label}
              </p>
              <p style={{ color: "#fff", fontSize: 16, fontWeight: 500, marginTop: 2 }}>{value}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** A single day card in the forecast row */
function ForecastCard({ day, isToday }) {
  const maxTemp = day.temp_max ?? day.tempMax;
  const minTemp = day.temp_min ?? day.tempMin;
  const feelsLike = day.feels_like ?? day.feelsLike;
  const windSpeed = day.wind_speed ?? day.windSpeed;
  const chanceOfRain = day.chance_of_rain ?? day.chanceOfRain;
  const uvIndex = day.uv_index ?? day.uvIndex;
  const uv = getUVLabel(uvIndex);

  return (
    <div style={{
      background: isToday
        ? "rgba(255,255,255,0.15)"
        : "rgba(255,255,255,0.06)",
      border: isToday
        ? "1px solid rgba(255,255,255,0.3)"
        : "1px solid rgba(255,255,255,0.08)",
      borderRadius: 16,
      padding: "20px 16px",
      minWidth: 140,
      flex: "1 1 140px",
      transition: "transform 0.2s, background 0.2s",
      cursor: "default"
    }}
      onMouseEnter={e => e.currentTarget.style.transform = "translateY(-4px)"}
      onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
    >
      {/* Day label */}
      <p style={{
        color: isToday ? "#fff" : "rgba(255,255,255,0.5)",
        fontSize: 12,
        textTransform: "uppercase",
        letterSpacing: 1,
        marginBottom: 8,
        fontWeight: isToday ? 600 : 400
      }}>
        {isToday ? "Today" : formatDate(day.date)}
      </p>

      {/* Icon + condition */}
      <div style={{ fontSize: 36, marginBottom: 8 }}>{day.icon}</div>
      <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 12, marginBottom: 12 }}>
        {day.condition}
      </p>

      {/* Temps */}
      <div style={{ display: "flex", gap: 8, marginBottom: 12, alignItems: "baseline" }}>
        <span style={{ color: getTempColor(maxTemp), fontSize: 20, fontWeight: 600 }}>
          {Math.round(maxTemp)}°
        </span>
        <span style={{ color: "rgba(255,255,255,0.4)", fontSize: 14 }}>
          {Math.round(minTemp)}°
        </span>
      </div>

      {/* Stats */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "rgba(255,255,255,0.45)", fontSize: 11 }}>💧 Humidity</span>
            <span style={{ color: "rgba(255,255,255,0.7)", fontSize: 11 }}>{day.humidity}%</span>
          </div>
          <Bar value={day.humidity} color="#2196F3" />
        </div>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "rgba(255,255,255,0.45)", fontSize: 11 }}>🌧️ Rain</span>
            <span style={{ color: "rgba(255,255,255,0.7)", fontSize: 11 }}>{chanceOfRain}%</span>
          </div>
          <Bar value={chanceOfRain} color="#4FC3F7" />
        </div>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "rgba(255,255,255,0.45)", fontSize: 11 }}>☀️ UV</span>
            <span style={{ fontSize: 11, color: uv.color }}>{uv.label}</span>
          </div>
          <Bar value={uvIndex} max={11} color={uv.color} />
        </div>
        <div style={{ marginTop: 4 }}>
          <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 11 }}>
            💨 {Math.round(windSpeed)} km/h · Feels {Math.round(feelsLike)}°C
          </p>
        </div>
      </div>
    </div>
  );
}


// ════════════════════════════════════════════════════════════
//  ALERT SUBSCRIPTION FORM
//  Demonstrates: controlled inputs, form state, POST request
// ════════════════════════════════════════════════════════════
function AlertForm({ selectedCity }) {
  /**
   * Controlled input: React state drives the input value.
   * Every keystroke calls setForm() → triggers re-render →
   * input shows updated value. React owns the source of truth.
   *
   * Uncontrolled inputs (no value prop, just ref) let the DOM
   * own the value — simpler but harder to validate in real time.
   */
  const [form, setForm] = useState({
    city: selectedCity || "",
    email: "",
    threshold: 35
  });
  const [status, setStatus] = useState(null);   // null | "loading" | "success" | "error"
  const [message, setMessage] = useState("");
  const [open, setOpen] = useState(false);

  // Keep city in sync when parent changes it
  useEffect(() => {
    setForm(f => ({ ...f, city: selectedCity || "" }));
  }, [selectedCity]);

  const handleChange = (field) => (e) => {
    /**
     * Functional state update: pass a function to setState.
     * This guarantees we read the LATEST state, not a stale
     * closure value. Important when updates happen in rapid
     * succession (fast typing).
     */
    setForm(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async () => {
    setStatus("loading");

    try {
      /**
       * POST request: we send JSON in the body.
       * Spring's @RequestBody + Jackson will deserialize this
       * into our AlertRequest Java object on the server.
       *
       * JSON.stringify() converts a JS object to a JSON string:
       *   { city: "Delhi", email: "...", threshold: 40 }
       *   → '{"city":"Delhi","email":"...","threshold":40}'
       */
      const res = await fetch(`${API_BASE}/alerts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          city: form.city,
          email: form.email,
          threshold: Number(form.threshold)
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Request failed");
      }

      const data = await res.json();
      setStatus("success");
      setMessage(data.message);
    } catch (err) {
      setStatus("error");
      setMessage(err.message);
    }
  };

  return (
    <div style={{ marginTop: 32 }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          background: "rgba(255,255,255,0.1)",
          border: "1px solid rgba(255,255,255,0.2)",
          color: "#fff",
          padding: "10px 20px",
          borderRadius: 10,
          cursor: "pointer",
          fontSize: 14,
          display: "flex",
          alignItems: "center",
          gap: 8
        }}
      >
        🔔 {open ? "Hide" : "Set Weather Alert"}
      </button>

      {open && (
        <div style={{
          marginTop: 16,
          background: "rgba(255,255,255,0.07)",
          border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: 16,
          padding: 24
        }}>
          <p style={{ color: "rgba(255,255,255,0.7)", marginBottom: 20, fontSize: 14 }}>
            Get notified when temperature exceeds your threshold.
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {[
              { label: "City",       field: "city",      type: "text",   placeholder: "Delhi" },
              { label: "Email",      field: "email",     type: "email",  placeholder: "you@example.com" },
              { label: "Threshold (°C)", field: "threshold", type: "number", placeholder: "35" }
            ].map(({ label, field, type, placeholder }) => (
              <div key={field} style={{ flex: "1 1 180px" }}>
                <label style={{ color: "rgba(255,255,255,0.5)", fontSize: 12, display: "block", marginBottom: 6 }}>
                  {label}
                </label>
                <input
                  type={type}
                  value={form[field]}
                  onChange={handleChange(field)}
                  placeholder={placeholder}
                  style={{
                    width: "100%",
                    background: "rgba(255,255,255,0.1)",
                    border: "1px solid rgba(255,255,255,0.2)",
                    borderRadius: 8,
                    padding: "10px 12px",
                    color: "#fff",
                    fontSize: 14,
                    outline: "none",
                    boxSizing: "border-box"
                  }}
                />
              </div>
            ))}
          </div>

          <button
            onClick={handleSubmit}
            disabled={status === "loading"}
            style={{
              marginTop: 16,
              background: status === "loading" ? "rgba(255,255,255,0.1)" : "#2196F3",
              border: "none",
              color: "#fff",
              padding: "10px 24px",
              borderRadius: 8,
              cursor: status === "loading" ? "default" : "pointer",
              fontSize: 14,
              fontWeight: 500
            }}
          >
            {status === "loading" ? "Subscribing..." : "Subscribe"}
          </button>

          {message && (
            <p style={{
              marginTop: 12,
              fontSize: 13,
              color: status === "success" ? "#4CAF50" : "#ff6b6b"
            }}>
              {status === "success" ? "✅" : "❌"} {message}
            </p>
          )}
        </div>
      )}
    </div>
  );
}


// ════════════════════════════════════════════════════════════
//  ROOT COMPONENT: WeatherApp
//
//  Component tree (parent → children):
//    WeatherApp
//      ├── CitySelector (buttons)
//      ├── DaysSelector (toggle)
//      ├── CurrentWeather (hero card)
//      ├── ForecastCard × N (day cards)
//      └── AlertForm (subscription form)
//
//  Data flow: DOWNWARD (props) and UPWARD (callbacks)
//    Parent passes data down via props.
//    Children communicate up by calling a callback prop
//    (e.g., onSelectCity → setCity in parent).
//    This is "lifting state up" — the pattern React uses
//    instead of two-way data binding.
// ════════════════════════════════════════════════════════════
export default function WeatherApp() {
  // App-level state
  const [city, setCity]   = useState("Delhi");
  const [days, setDays]   = useState(7);

  // Fetch data using our custom hook
  const { data, loading, error, refetch } = useWeather(city, days);

  return (
    <>
      {/* Global CSS: keyframe for spinner */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0f1117; }
        input:focus { border-color: rgba(255,255,255,0.4) !important; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: rgba(255,255,255,0.05); }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 3px; }
      `}</style>

      {/* ── Background ── */}
      <div style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #0f1117 0%, #1a1f2e 40%, #0d1b2a 100%)",
        padding: "32px 16px",
        fontFamily: "'Segoe UI', system-ui, sans-serif"
      }}>
        <div style={{ maxWidth: 960, margin: "0 auto" }}>

          {/* ── Header ── */}
          <div style={{ marginBottom: 32 }}>
            <h1 style={{
              color: "#fff",
              fontSize: 28,
              fontWeight: 300,
              letterSpacing: -0.5,
              marginBottom: 4
            }}>
              ☁️ Weather Forecast
            </h1>
           
          </div>

          {/* ── City Selector ── */}
          <div style={{ marginBottom: 20 }}>
            <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 12, marginBottom: 10, textTransform: "uppercase", letterSpacing: 1 }}>
              Select City
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {CITIES.map(c => (
                <button
                  key={c}
                  onClick={() => setCity(c)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 20,
                    border: city === c
                      ? "1px solid rgba(255,255,255,0.6)"
                      : "1px solid rgba(255,255,255,0.15)",
                    background: city === c
                      ? "rgba(255,255,255,0.15)"
                      : "rgba(255,255,255,0.05)",
                    color: city === c ? "#fff" : "rgba(255,255,255,0.5)",
                    cursor: "pointer",
                    fontSize: 13,
                    fontWeight: city === c ? 500 : 400,
                    transition: "all 0.2s"
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* ── Days Selector ── */}
          <div style={{ marginBottom: 28 }}>
            <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 12, marginBottom: 10, textTransform: "uppercase", letterSpacing: 1 }}>
              Forecast Days
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              {[3, 5, 7, 10, 14].map(d => (
                <button
                  key={d}
                  onClick={() => setDays(d)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: 8,
                    border: days === d
                      ? "1px solid #2196F3"
                      : "1px solid rgba(255,255,255,0.1)",
                    background: days === d ? "rgba(33,150,243,0.2)" : "transparent",
                    color: days === d ? "#2196F3" : "rgba(255,255,255,0.4)",
                    cursor: "pointer",
                    fontSize: 13,
                    transition: "all 0.2s"
                  }}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>

          {/* ── Main Content ── */}
          {loading && <Spinner />}
          {error   && <ErrorCard message={error} onRetry={refetch} />}

          {/**
           * Conditional rendering:
           * !loading && !error && data → only render when we have data.
           * This is the React pattern: JS && expression evaluates to
           * the right side when left is truthy, so it renders only then.
           */}
          {!loading && !error && data && (
            <>
              <CurrentWeather data={data} />

              {/* ── Forecast Row ── */}
              <div style={{ marginBottom: 16 }}>
                <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 12, marginBottom: 12, textTransform: "uppercase", letterSpacing: 1 }}>
                  {days}-Day Forecast
                </p>
                <div style={{
                  display: "flex",
                  gap: 12,
                  overflowX: "auto",
                  paddingBottom: 8
                }}>
                  {data.forecast?.map((day, i) => (
                    /**
                     * key prop: React's reconciler needs a stable unique key
                     * to track which list item is which across re-renders.
                     * Without key, React may wrongly reuse DOM nodes → bugs.
                     * We use i (index) here since we have no unique ID per day.
                     */
                    <ForecastCard
                      key={i}
                      day={day}
                      isToday={i === 0}
                    />
                  ))}
                </div>
              </div>

             

              <AlertForm selectedCity={city} />
            </>
          )}
        </div>
      </div>
    </>
  );
}