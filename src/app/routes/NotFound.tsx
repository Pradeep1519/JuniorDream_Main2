import { Link } from "react-router";
import { Container } from "@/components/common/Container";

export function NotFound({ homePath = "/" }: { homePath?: string }) {
  return (
    <Container className="py-24 text-center">
      <p className="m-0 text-[0.65rem] font-medium uppercase tracking-[0.2em] text-black/40">404</p>
      <h1 className="mt-3 text-4xl font-light text-black" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>Page not found</h1>
      <p className="mt-4 text-sm leading-7 text-black/60">This page doesn’t exist or may have moved.</p>
      <Link to={homePath} className="mt-7 inline-flex min-h-11 items-center bg-black px-5 py-3 text-xs font-medium uppercase tracking-[0.1em] text-white no-underline">Back to home</Link>
    </Container>
  );
}

export default NotFound;
