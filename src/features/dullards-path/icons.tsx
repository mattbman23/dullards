// Original SVG symbols and brush filter from the supplied red edition.
export function Symbols() {
	return (
		<svg className="defs" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
			<defs>
				<symbol id="search" viewBox="0 0 24 24">
					<circle cx="10.5" cy="10.5" r="7.4" />
					<path d="m16 16 5 5" />
				</symbol>
				<symbol id="moon" viewBox="0 0 24 24">
					<path d="M20.9 14A9.1 9.1 0 0 1 10 3a9.2 9.2 0 1 0 10.9 11Z" />
				</symbol>
				<symbol id="sun" viewBox="0 0 24 24">
					<circle cx="12" cy="12" r="4.4" />
					<path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" />
				</symbol>
				<symbol id="save" viewBox="0 0 24 24">
					<path d="M6.4 3.2h11.2a1 1 0 0 1 1 1v17L12 16.6l-6.6 4.6v-17a1 1 0 0 1 1-1Z" />
				</symbol>
				<symbol id="copy" viewBox="0 0 24 24">
					<rect x="8.5" y="8.5" width="12" height="13" rx="2" />
					<path d="M15.4 5.7V5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2H6" />
				</symbol>
				<symbol id="ok" viewBox="0 0 24 24">
					<path d="m4 12 5 5L20 6" />
				</symbol>
				<symbol id="read" viewBox="0 0 24 24">
					<path d="M12 6C9 4 5 3.8 1.8 4.8v14C5 17.8 9 18 12 20c3-2 7-2.2 10.2-1.2v-14C19 3.8 15 4 12 6v14" />
				</symbol>
				<symbol id="next" viewBox="0 0 24 24">
					<path d="m9 5 7 7-7 7" />
				</symbol>
				<symbol id="prev" viewBox="0 0 24 24">
					<path d="m15 5-7 7 7 7" />
				</symbol>
				<symbol id="close" viewBox="0 0 24 24">
					<path d="m5 5 14 14M5 19 19 5" />
				</symbol>
				<symbol id="bars" viewBox="0 0 24 24">
					<path d="M2 6h20M2 12h20M2 18h20" />
				</symbol>
				<symbol
					id="sprig"
					viewBox="0 0 60 28"
					fill="currentColor"
					stroke="none"
				>
					<path d="M0 22Q25 19 58 5 45 13 1 24ZM6 22Q15 18 21 6q-1 10-15 16m12-3q4-4 10-17 3 12-10 17M29 15Q35 3 47 2q-5 8-18 13M14 21q8-2 20 5-10 1-20-5m13-5q9-3 22 4-13 1-22-4m12-5Q48 9 57 14q-10 2-18-3" />
				</symbol>
				<filter id="rough">
					<feTurbulence
						type="fractalNoise"
						baseFrequency=".22"
						numOctaves="3"
						result="noise"
					/>
					<feDisplacementMap
						in="SourceGraphic"
						in2="noise"
						scale="4"
						xChannelSelector="R"
						yChannelSelector="G"
					/>
				</filter>
			</defs>
		</svg>
	);
}

export function Icon({ name }: { name: string }) {
	return (
		<svg aria-hidden="true">
			<use href={`#${name}`} />
		</svg>
	);
}
