import { FileText, MessagesSquare, Search, Workflow } from "lucide-react";
export function Illustration() {
  const icons = [FileText, Search, MessagesSquare, Workflow];
  return (
    <svg className="art" viewBox="0 0 600 500" aria-hidden>
      <defs>
        <pattern id="dots" width="19" height="19" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.25" fill="#93b5f8" />
        </pattern>
        <radialGradient id="fog">
          <stop stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="fade">
          <ellipse cx="300" cy="250" rx="320" ry="255" fill="url(#fog)" />
        </mask>
        <linearGradient id="top" x2="1" y2="1">
          <stop stopColor="#75b2ff" />
          <stop offset=".45" stopColor="#387cff" />
          <stop offset="1" stopColor="#1544ea" />
        </linearGradient>
        <linearGradient id="edge">
          <stop stopColor="#377cff" />
          <stop offset=".5" stopColor="#113bdc" />
          <stop offset="1" stopColor="#659cff" />
        </linearGradient>
        <linearGradient id="glass" x2=".75" y2="1">
          <stop stopColor="white" />
          <stop offset="1" stopColor="#dceaff" />
        </linearGradient>
        <filter id="shadow" x="-50%" y="-60%" width="200%" height="250%">
          <feDropShadow
            dx="0"
            dy="15"
            stdDeviation="13"
            floodColor="#2458d8"
            floodOpacity=".25"
          />
        </filter>
        <path
          id="plate"
          d="M-126 -10 L-15 -74 Q0 -82 15 -74 L126 -10 Q143 0 126 10 L15 74 Q0 82 -15 74 L-126 10 Q-143 0 -126 -10Z"
        />
        <path
          id="rim"
          d="M-134.5 0V15 Q-134 20 -126 25 L-15 89 Q0 97 15 89 L126 25 Q134 20 134.5 15 V0Z"
        />
      </defs>
      <rect
        width="600"
        height="500"
        mask="url(#fade)"
        fill="url(#dots)"
        opacity=".85"
      />
      {[1, -1].map((x) =>
        [1, -1].map((y) => (
          <g
            key={x + "," + y}
            transform={"translate(300 262) scale(" + x + " " + y + ")"}
            fill="none"
            stroke="#97baff"
            strokeWidth="1.6"
          >
            <path
              d="M66 40 L119 71 Q130 78 140 72 L179 50 Q189 44 199 50 L257 83"
              strokeDasharray="4 5"
            />
            <path d="M35 58 L115 104 Q127 111 138 105 L213 63" />
            <path d="M79 15 L151 57 Q160 62 170 56 L216 30 L244 46" />
            <circle cx="151" cy="100" r="5" fill="#367bff" stroke="white" />
            <circle cx="244" cy="46" r="3" fill="#7caaff" />
            <circle cx="257" cy="83" r="3" fill="#7caaff" />
          </g>
        )),
      )}
      {[316, 257, 198].map((y, i) => (
        <g key={y} transform={"translate(300 " + y + ")"} filter="url(#shadow)">
          <use
            href="#rim"
            fill={i === 2 ? "url(#edge)" : "#b4ceff"}
            stroke={i === 2 ? "#2864fe" : "#8eb6ff"}
          />
          <use
            href="#plate"
            fill={i === 2 ? "url(#top)" : "url(#glass)"}
            stroke="white"
            strokeWidth="2"
          />
          <use
            href="#plate"
            transform="scale(.92)"
            fill="none"
            stroke={i === 2 ? "#9ecbff" : "white"}
          />
          {i !== 2 &&
            [0, 1, 2].map((n) => (
              <circle
                key={n}
                cx={84 + n * 10}
                cy={42 - n * 5.7}
                r="2.7"
                fill="#397bff"
              />
            ))}
        </g>
      ))}
      <g transform="translate(300 198) scale(1.1 .76)" fill="white">
        <path d="M-8 -49 Q-3 -10 37 -4 Q-3 1 -8 42 Q-14 1 -54 -4 Q-14 -10 -8 -49" />
        <path d="M36 -50 Q38 -32 57 -30 Q38 -27 36 -9 Q33 -27 15 -30 Q33 -32 36 -50 M40 8 Q42 21 55 23 Q42 25 40 38 Q38 25 25 23 Q38 21 40 8" />
      </g>
      {icons.map((Icon, i) => (
        <g
          key={i}
          transform={
            "translate(" + (i % 2 ? 509 : 91) + " " + (i < 2 ? 151 : 337) + ")"
          }
          filter="url(#shadow)"
        >
          <rect x="-34" y="-31" width="68" height="68" rx="17" fill="#c3d8ff" />
          <rect
            x="-34"
            y="-35"
            width="68"
            height="68"
            rx="17"
            fill="white"
            stroke="#ccddff"
          />
          <Icon
            x="-16"
            y="-17"
            width="32"
            height="32"
            color="#2767f9"
            strokeWidth="1.8"
          />
        </g>
      ))}
    </svg>
  );
}
