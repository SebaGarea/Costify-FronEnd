import { Text } from "@chakra-ui/react";
import { PublicPage, Section, Mail } from "./PublicPage.jsx";

const Privacidad = () => (
  <PublicPage title="Política de privacidad">
    <Text lineHeight="1.7">
      Esta política explica qué datos guarda el asistente de mensajes de El Portal Herrería (herrería y muebles) cuando
      nos escribís por Instagram, para qué los usamos y con quién se comparten.
    </Text>

    <Section title="Qué datos guardamos">
      <Text>Tu identificador de usuario de Instagram (el que nos envía Meta para poder responderte).</Text>
      <Text>Los mensajes de la conversación: lo que nos escribís y lo que te responde el asistente.</Text>
      <Text>Los datos que vos decidas pasarnos en el chat, por ejemplo tu código postal para cotizar un envío, medidas o el producto que te interesa.</Text>
    </Section>

    <Section title="Para qué los usamos">
      <Text>Responder tus consultas sobre productos, precios y plazos.</Text>
      <Text>Cotizar el envío cuando lo necesitás.</Text>
      <Text>Pasar tu consulta a una persona del equipo cuando corresponde (por ejemplo para comprar o señar).</Text>
      <Text>No usamos tus datos para publicidad ni los vendemos.</Text>
    </Section>

    <Section title="Con quién se comparten">
      <Text>Meta (Instagram): la conversación viaja por la plataforma de Meta, que tiene su propia política de privacidad.</Text>
      <Text>Anthropic: para generar las respuestas, el texto de la conversación se envía a la inteligencia artificial de Anthropic. Solo se usa para responderte.</Text>
      <Text>No vendemos tus datos ni los compartimos con otros terceros.</Text>
    </Section>

    <Section title="Cuánto tiempo los guardamos">
      <Text>Guardamos la conversación mientras sea necesaria para atenderte y dar seguimiento a tu consulta o compra. Podés pedir que la borremos cuando quieras.</Text>
    </Section>

    <Section title="Tus derechos">
      <Text>Podés pedirnos acceso a tus datos, que los corrijamos o que los borremos. Mirá cómo hacerlo en <a href="/borrado-de-datos" style={{ color: "#2563eb", textDecoration: "underline" }}>Borrado de datos</a>.</Text>
    </Section>

    <Section title="Contacto">
      <Text>Para cualquier consulta sobre esta política escribinos a <Mail />.</Text>
    </Section>
  </PublicPage>
);

export default Privacidad;
