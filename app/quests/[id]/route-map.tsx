"use client";

import { useState } from "react";
import { directions, mapsSearch } from "@/lib/adventure";
import { describeStop } from "@/lib/quest-plan";
import paths from "../passport/boroughs.json";
import styles from "./details.module.css";

export default function RouteMap({ steps, borough }: { steps: string[]; borough: string }) {
  const entries = steps.map(describeStop);
  const [stops, setStops] = useState(() => entries.map(entry => entry.place));
  const [editing, setEditing] = useState(false);
  const complete = stops.every(stop => stop.trim());
  function editStop(index: number) {
    setEditing(true);
    requestAnimationFrame(() => {
      const input = document.getElementById(`place-${index}`);
      input?.focus({ preventScroll: true });
      input?.scrollIntoView({ block: "center" });
    });
  }
  const route = complete && directions(stops, borough);
  const update = (index: number, value: string) =>
    setStops(current => current.map((stop, i) => i === index ? value : stop));

  return <div className={styles.layout}>
    <section className={styles.itinerary} aria-labelledby="stops-heading">
      <div className={styles.toolbar}>
        <h2 id="stops-heading">Your itinerary</h2>
        <button type="button" className="vote-button" aria-expanded={editing}
          aria-controls="stops" onClick={() => setEditing(!editing)}>
          {editing ? "Done editing" : "Edit stops"}
        </button>
      </div>
      {editing && <p className={styles.hint}>Changes apply to your map links until you leave this page.</p>}
      <ol id="stops">
        {entries.map(({ description }, index) => {
          const place = stops[index].trim();
          return <li key={index}>
            <span aria-hidden="true" className={styles.number}>{index + 1}</span>
            <div>
              {editing ? <label>Stop {index + 1} · Place name
                <input id={`place-${index}`} className="field" maxLength={150} value={stops[index]}
                  placeholder="Enter a place or address" onChange={event => update(index, event.target.value)} />
              </label> : <h3>{place || `Stop ${index + 1}`}</h3>}
              <p>{description}</p>
              {place ? <a className={styles.mapLink} target="_blank" rel="noreferrer"
                aria-label={`Find ${place} in Google Maps`} href={mapsSearch(place, borough)}>View on Google Maps ↗</a>
                : !editing && <button className={styles.mapLink} onClick={() => editStop(index)}>+ Add place name</button>}
            </div>
          </li>;
        })}
      </ol>
    </section>
    <aside className={styles.overview} aria-label="Borough overview and directions">
      <div className={styles.map}>
        <div><p>NYC · {steps.length} {steps.length === 1 ? "stop" : "stops"}</p><h2>{borough}</h2></div>
        <svg viewBox="0 0 530 530" role="img" aria-label={`${borough} highlighted on a map of New York City`}>
          {Object.entries(paths).map(([name, d]) =>
            <path key={name} d={d} fill={name === borough ? "#bd226e" : "#c3b2e1"} stroke="#fff" strokeWidth="2" />)}
        </svg>
        <a href="https://data.cityofnewyork.us/d/gthc-hcne" className="underline">NYC Open Data</a>
      </div>
      <div className={styles.directions}>
        {route ? <a className="button" href={route} target="_blank" rel="noreferrer">Get directions ↗</a>
          : complete ? <a className="button" href={mapsSearch(stops[0], borough)} target="_blank" rel="noreferrer">Open in Google Maps ↗</a>
          : <button className="button" onClick={() => editStop(stops.findIndex(stop => !stop.trim()))}>Add missing stops</button>}
        <p>{complete ? "Check the suggested places and opening hours before heading out." : "Enter a place for each stop to get directions."}</p>
      </div>
    </aside>
  </div>;
}
