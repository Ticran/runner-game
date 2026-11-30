import { useEffect, useRef } from "react";

const W = 800,
  H = 300,
  GROUND = 240;
const GRAVITY = 2400,
  JUMP = -800;
const START_SPEED = 1000,
  MAX_SPEED = 10000,
  ACCEL = 8; // px/s, px/s, px/s²

const hit = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export default function App() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const ctx = canvasRef.current.getContext("2d");
    let player, obstacles, speed, score, spawnGap, travelled, over;
    let best = 0;

    const reset = () => {
      player = { x: 80, y: GROUND - 40, w: 40, h: 40, vy: 0, onGround: true };
      obstacles = [];
      speed = START_SPEED;
      score = 0;
      travelled = 0;
      spawnGap = speed * 1.2;
      over = false;
    };
    reset();

    const onKey = (e) => {
      if (e.code !== "Space") return;
      e.preventDefault(); // evita que la página haga scroll
      if (e.repeat) return;
      if (over) return reset();
      if (player.onGround) {
        player.vy = JUMP;
        player.onGround = false;
      }
    };
    window.addEventListener("keydown", onKey);

    const spawn = () => {
      const h = 30 + Math.random() * 30;
      const w = 20 + Math.random() * 20;
      obstacles.push({ x: W, y: GROUND - h, w, h });
    };

    let last = performance.now();
    let raf;

    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      // UPDATE
      if (!over) {
        speed = Math.min(speed + ACCEL * dt, MAX_SPEED);
        score += (speed * dt) / 10;

        player.vy += GRAVITY * dt;
        player.y += player.vy * dt;
        if (player.y >= GROUND - player.h) {
          player.y = GROUND - player.h;
          player.vy = 0;
          player.onGround = true;
        }

        // spawn por distancia recorrida, con separación proporcional a la velocidad
        travelled += speed * dt;
        if (travelled >= spawnGap) {
          spawn();
          travelled = 0;
          spawnGap = speed * (0.9 + Math.random() * 0.8);
        }

        for (const o of obstacles) o.x -= speed * dt;
        obstacles = obstacles.filter((o) => o.x + o.w > 0); // limpiar los que salieron

        // hitbox del jugador un poco más chica que el sprite: se siente más justo
        const hb = {
          x: player.x + 4,
          y: player.y + 4,
          w: player.w - 8,
          h: player.h - 8,
        };
        if (obstacles.some((o) => hit(hb, o))) {
          over = true;
          best = Math.max(best, Math.floor(score));
        }
      }

      // DRAW
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#334155";
      ctx.fillRect(0, GROUND, W, 4);

      ctx.fillStyle = "#44ef7d";
      for (const o of obstacles) ctx.fillRect(o.x, o.y, o.w, o.h);

      ctx.fillStyle = over ? "#94a3b8" : "#0b49f5";
      ctx.fillRect(player.x, player.y, player.w, player.h);

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "20px monospace";
      ctx.textAlign = "right";
      ctx.fillText(`${Math.floor(score)}  (best ${best})`, W - 16, 30);

      if (over) {
        ctx.textAlign = "center";
        ctx.font = "32px monospace";
        ctx.fillText("GAME OVER", W / 2, 120);
        ctx.font = "16px monospace";
        ctx.fillText("Espacio para reiniciar", W / 2, 150);
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      className="rounded-lg bg-slate-900"
    />
  );
}
