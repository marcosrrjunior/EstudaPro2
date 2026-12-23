/** Decorative vector drawings: no network requests, canvas loops or focus stops. */
export function StudyArtwork({kind='books'}:{kind?:'books'|'cards'|'notebook'|'empty'}){
 return <svg className={'study-artwork study-artwork-'+kind} viewBox="0 0 160 140" fill="none" aria-hidden="true" focusable="false">
  <circle cx="80" cy="72" r="58" fill="currentColor" opacity=".08"/>
  <g className="study-art-spark" stroke="#e6ad16" strokeWidth="3" strokeLinecap="round"><path d="M133 19v14m-7-7h14M22 93v10m-5-5h10"/></g>
  <circle cx="23" cy="34" r="5" fill="#e34b40"/><circle cx="137" cy="106" r="4" fill="#285fe1"/>
  <g className="study-art-object" stroke="#263044" strokeWidth="2.5" strokeLinejoin="round">
   {kind==='cards'?<><rect x="35" y="35" width="80" height="88" rx="10" fill="#f2c72c" transform="rotate(-13 35 35)"/><rect x="51" y="23" width="80" height="94" rx="10" fill="#fffaf5" transform="rotate(8 51 23)"/><path d="m69 78 13 13 28-31" stroke="#cf3c32" strokeWidth="7" strokeLinecap="round"/><path d="m68 43 36 5" stroke="#b9c7df" strokeLinecap="round"/></>:kind==='notebook'?<><rect x="39" y="24" width="78" height="100" rx="9" fill="#f2c72c"/><path d="M55 24v100"/><path d="M33 42h13m-13 20h13m-13 20h13m-13 20h13" strokeWidth="5" strokeLinecap="round"/><rect x="67" y="43" width="36" height="29" rx="4" fill="#fffaf5"/><path d="M74 53h22m-22 10h14" stroke="#285fe1" strokeLinecap="round"/><path d="m112 98 18-57 9 3-18 57-10 11z" fill="#e34b40"/><path d="m112 98 9 3-10 11z" fill="#fffaf5"/></>:kind==='empty'?<><path d="M27 49a7 7 0 0 1 7-7h36l12 12h44a7 7 0 0 1 7 7v50H27z" fill="#f2c72c"/><path d="m27 67 106-1-12 48H36z" fill="#fffaf5"/><path d="M60 88h40m-20-20v40" stroke="#285fe1" strokeWidth="5" strokeLinecap="round"/></>:<><rect x="29" y="96" width="104" height="23" rx="5" fill="#e34b40"/><path d="M43 102h80m-80 9h80" stroke="#fffaf5"/><path d="M35 85V32c18-6 31-1 45 10 14-11 29-16 46-10v53c-17-4-32 0-46 10-14-10-27-14-45-10Z" fill="#fffaf5"/><path d="M80 42v53" stroke="#285fe1"/><path d="m46 46 22 6m-22 7 22 6m-22 7 22 6m24-26 22-6m-22 19 22-6m-22 19 22-6" stroke="#8fa7d1" strokeLinecap="round"/><path d="M100 32v23l7-5 7 3V29" fill="#f2c72c"/></>}
  </g>
 </svg>;
}
