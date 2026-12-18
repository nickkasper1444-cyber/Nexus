type Forecast={date:string;min:number;max:number;precip:number;description:string};
type WeatherData={location?:string;temp:number;description:string;humidity:number;wind:number;precip:number;forecast?:Forecast[]};
export default function WeatherPanel({weather,error,location,onLocation}:{weather:WeatherData|null;error:string;location:string;onLocation:(value:string)=>void}) {
  return <article className="weather-card weather-expanded">
    <div className="card-head"><span>WETTER <i className="live-dot"/></span>
      <select aria-label="Wetterstandort" value={location} onChange={e=>onLocation(e.target.value)}>{['Görlitz','Berlin','Hamburg','München','Köln','Wien','Zürich'].map(city=><option key={city}>{city}</option>)}</select></div>
    {weather?<><div className="weather-reading"><strong>{Math.round(weather.temp)}°</strong><div><b>{weather.description}</b><small>Aktuell · {weather.location||location}</small></div></div>
      <div className="weather-metrics"><div><span>REGEN</span><b>{weather.precip??'—'} %</b></div><div><span>WIND</span><b>{Math.round(weather.wind)} km/h</b></div><div><span>FEUCHTE</span><b>{weather.humidity} %</b></div></div>
      <div className="weather-forecast">{weather.forecast?.slice(0,4).map(day=><div key={day.date}><span>{new Date(day.date+'T12:00:00').toLocaleDateString('de-DE',{weekday:'short'})}</span><b>{Math.round(day.max)}°</b><small>{Math.round(day.min)}° · {day.precip}%</small></div>)}</div>
    </>:<p className="weather-message">{error||'Wetterdaten werden geladen …'}</p>}
  </article>;
}
