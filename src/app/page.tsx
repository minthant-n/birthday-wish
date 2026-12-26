export default function HomePage() {
  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.75rem",
        padding: "2rem",
        textAlign: "center",
      }}
    >
      <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: "2.5rem", margin: 0 }}>
        WishBooth
      </h1>
      <p style={{ margin: 0, opacity: 0.8 }}>
        The birthday wish studio is being built here, one slice at a time.
      </p>
    </main>
  );
}
