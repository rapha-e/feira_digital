import React from "react";
import type { Metadata } from "next";
import { LandingSinglePlayer } from "@/components/LandingSinglePlayer";

export const metadata: Metadata = {
  title: "Crie seu Catálogo Digital Grátis para Bio do Instagram e WhatsApp",
  description:
    "Pare de mandar fotos soltas no WhatsApp. Crie seu catálogo digital gratuito em 2 minutos com link exclusivo para a bio do Instagram, sacola de pedidos e QR Code.",
  alternates: {
    canonical: "/criar-catalogo",
  },
};

export default function CriarCatalogoPage() {
  return <LandingSinglePlayer />;
}
