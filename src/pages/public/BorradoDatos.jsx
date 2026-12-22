import { Text } from "@chakra-ui/react";
import { PublicPage, Section, Mail } from "./PublicPage.jsx";

const BorradoDatos = () => (
  <PublicPage title="Borrado de datos">
    <Text lineHeight="1.7">
      Si escribiste a El Portal Herrería por Instagram y querés que borremos tus datos, podés pedirlo cuando quieras.
    </Text>

    <Section title="Cómo pedirlo">
      <Text>1. Escribinos a <Mail /> con el asunto "Borrado de datos".</Text>
      <Text>2. Indicanos tu usuario de Instagram, para poder encontrar tu conversación.</Text>
      <Text>3. También podés pedirlo directamente por mensaje en nuestro Instagram.</Text>
    </Section>

    <Section title="Qué borramos">
      <Text>Tu identificador de usuario de Instagram, los mensajes de la conversación y los datos que nos hayas pasado en el chat (por ejemplo el código postal).</Text>
    </Section>

    <Section title="Plazo">
      <Text>Procesamos el pedido en un plazo máximo de 30 días y te confirmamos por el mismo medio cuando esté hecho.</Text>
    </Section>

    <Section title="Importante">
      <Text>Los mensajes también quedan en tu cuenta de Instagram y en Meta; para borrarlos de ahí tenés que hacerlo desde tu cuenta o según la política de Meta.</Text>
    </Section>
  </PublicPage>
);

export default BorradoDatos;
