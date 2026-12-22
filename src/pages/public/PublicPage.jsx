import { Box, Container, Heading, Text, Link, VStack } from "@chakra-ui/react";

export const CONTACTO_EMAIL = "elportal.herreria@gmail.com"; // A CONFIRMAR por Sebi
export const PUBLIC_PAGES_UPDATED = "22 de diciembre de 2026";

export const PublicPage = ({ title, children }) => (
  <Box minH="100vh" bg="white" color="gray.800" py={{ base: 8, md: 14 }}>
    <Container maxW="3xl">
      <VStack align="stretch" spacing={5}>
        <Text fontSize="sm" color="gray.500" fontWeight="600">El Portal Herrería</Text>
        <Heading as="h1" size="xl">{title}</Heading>
        <Text fontSize="sm" color="gray.500">Última actualización: {PUBLIC_PAGES_UPDATED}</Text>
        {children}
      </VStack>
    </Container>
  </Box>
);

export const Section = ({ title, children }) => (
  <Box>
    <Heading as="h2" size="md" mb={2}>{title}</Heading>
    <VStack align="stretch" spacing={2} lineHeight="1.7">{children}</VStack>
  </Box>
);

export const Mail = () => (
  <Link href={`mailto:${CONTACTO_EMAIL}`} color="blue.600" textDecoration="underline">{CONTACTO_EMAIL}</Link>
);
