import { Box, Card, CardBody, Collapse, Flex, Heading, Text, useColorModeValue, useDisclosure } from "@chakra-ui/react";
import { ChevronDownIcon, ChevronUpIcon } from "@chakra-ui/icons";

/** Tarjeta de Configuración que arranca cerrada; se abre tocando el encabezado. */
export const SeccionPlegable = ({ titulo, descripcion, children }) => {
  const { isOpen, onToggle } = useDisclosure();
  const cardBg = useColorModeValue("white", "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const muted = useColorModeValue("gray.600", "gray.400");
  const hover = useColorModeValue("gray.50", "whiteAlpha.50");

  return (
    <Card bg={cardBg} borderColor={borderColor} borderWidth="1px">
      <Flex
        as="button"
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        textAlign="left"
        align="center"
        justify="space-between"
        gap={4}
        px={5}
        py={4}
        borderRadius="inherit"
        _hover={{ bg: hover }}
      >
        <Box>
          <Heading size="md">{titulo}</Heading>
          {descripcion && (
            <Text color={muted} fontSize="sm" mt={1}>
              {descripcion}
            </Text>
          )}
        </Box>
        {isOpen ? <ChevronUpIcon boxSize={5} /> : <ChevronDownIcon boxSize={5} />}
      </Flex>
      <Collapse in={isOpen} animateOpacity>
        <CardBody pt={2}>{children}</CardBody>
      </Collapse>
    </Card>
  );
};
