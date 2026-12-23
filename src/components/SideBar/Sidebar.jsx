import {
  IconButton,
  Avatar,
  Badge,
  Box,
  CloseButton,
  Flex,
  HStack,
  VStack,
  Icon,
  useColorModeValue,
  Text,
  Drawer,
  DrawerContent,
  useDisclosure,
  Menu,
  MenuButton,
  MenuDivider,
  MenuItem,
  MenuList,
  useColorMode,
  Button,
  Image,
} from "@chakra-ui/react";
import { useEffect } from "react";
import { MoonIcon, SunIcon } from "@chakra-ui/icons";
import {
  FiHome,
  FiTrendingUp,
  FiCompass,
  FiSettings,
  FiMenu,
  FiChevronDown,
  FiCheckSquare,
  FiMessageCircle,
  FiInbox,
  FiBell,
} from "react-icons/fi";
import { FaHammer, FaRobot, FaCashRegister } from "react-icons/fa";
import { PiAlignLeftDuotone } from "react-icons/pi";
import { CiViewList } from "react-icons/ci";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/auth/useAuth.jsx";
import { useBandejaPendientes } from "../../hooks/bot/useBandejaPendientes.js";
import { textoAvisoBandeja } from "../Bandeja/bandejaUtils.js";

const LinkItems = [
  { name: "Inicio", icon: FiHome, to: "/" },
  { name: "Ventas", icon: PiAlignLeftDuotone, to: "/ventas" },
  { name: "Caja", icon: FaCashRegister, to: "/caja" },
  { name: "Planillas", icon: FiTrendingUp, to: "/plantillas" },
  { name: "Productos", icon: FiCompass, to: "/productos" },
  { name: "Materia Primas", icon: FaHammer, to: "/materias-primas" },
  { name: "Lista de Compras", icon: CiViewList, to: "/lista-compras" },
  { name: "Tareas", icon: FiCheckSquare, to: "/tareas" },
  { name: "Asistente IA", icon: FaRobot, to: "/asistente" },
  { name: "Bot de ventas", icon: FiMessageCircle, to: "/bot/catalogo", activoEn: "/bot/catalogo" },
  { name: "Bandeja del bot", icon: FiInbox, to: "/bot/conversaciones" },
];

export const SidebarWithHeader = ({ children }) => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { setColorMode } = useColorMode();

  const handleLogout = () => {
    signOut();
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    if (!user?.themePreference) return;
    setColorMode(user.themePreference);
  }, [user?.themePreference, setColorMode]);

  return (
    <Box bg={useColorModeValue("gray.100", "gray.900")}> 
      <SidebarContent onClose={onClose} display={{ base: "none", md: "block" }} />
      <Drawer
        isOpen={isOpen}
        placement="left"
        onClose={onClose}
        returnFocusOnClose={false}
        onOverlayClick={onClose}
        size="full"
      >
        <DrawerContent>
          <SidebarContent onClose={onClose} />
        </DrawerContent>
      </Drawer>

      <MobileNav onOpen={onOpen} user={user} onLogout={handleLogout} />
      <Box ml={{ base: 0, md: 56 }} p="4">
        {children}
      </Box>
    </Box>
  );
};

const SidebarContent = ({ onClose, ...rest }) => {
  const { colorMode } = useColorMode();
  const logoSrc = colorMode === "dark" ? "/logo-light.png" : "/logo-dark.png";

  return (
    <Box
      transition="3s ease"
      bg={useColorModeValue("white", "gray.900")}
      borderRight="1px"
      borderRightColor={useColorModeValue("gray.200", "gray.700")}
      w={{ base: "full", md: 56 }}
      pos="fixed"
      h="full"
      // El menú tiene más items que alto en celulares y compus chicas: tiene que poder scrollear.
      // 100dvh = alto realmente visible (en iPhone, 100% queda detrás de la barra de Safari).
      overflowY="auto"
      overscrollBehavior="contain"
      pb="calc(env(safe-area-inset-bottom) + 24px)"
      sx={{ "@supports (height: 100dvh)": { height: "100dvh" } }}
      {...rest}
    >
      <Flex
        h="20"
        alignItems="center"
        mx="8"
        justifyContent="space-between"
        pt="8"
        mb="6"
      >
        <Image src={logoSrc} alt="Costify Logo" h="40" w="auto" objectFit="contain" />
        <CloseButton display={{ base: "flex", md: "none" }} onClick={onClose} />
      </Flex>

      {LinkItems.map((link) => (
        <NavItem key={link.name} icon={link.icon} to={link.to} activoEn={link.activoEn} onClose={onClose}>
          {link.name}
        </NavItem>
      ))}
    </Box>
  );
};

const NavItem = ({ icon, children, to, activoEn, onClose, ...rest }) => {
  const { pathname } = useLocation();
  const isActive = to === "/" ? pathname === "/" : pathname.startsWith(activoEn || to);

  return (
    <Box
      as={Link}
      to={to}
      style={{ textDecoration: "none" }}
      borderRadius="lg"
      _focusVisible={{ boxShadow: "outline" }}
      onClick={() => onClose?.()}
    >
      <Flex
        align="center"
        p="4"
        mx="4"
        borderRadius="lg"
        role="group"
        cursor="pointer"
        aria-current={isActive ? "page" : undefined}
        bg={isActive ? "cyan.400" : "transparent"}
        color={isActive ? "white" : "inherit"}
        fontWeight={isActive ? "semibold" : "normal"}
        transition="background-color 0.15s ease, color 0.15s ease"
        _hover={{
          bg: "cyan.400",
          color: "white",
        }}
        {...rest}
      >
        {icon && (
          <Icon
            mr="4"
            fontSize="16"
            _groupHover={{
              color: "white",
            }}
            as={icon}
          />
        )}
        {children}
      </Flex>
    </Box>
  );
};

const MobileNav = ({ onOpen, user, onLogout, ...rest }) => {
  const { colorMode, toggleColorMode } = useColorMode();
  const displayName = user?.nombre_completo ??
  (user?.first_name && user?.last_name
    ? `${user.first_name} ${user.last_name}`
    : user?.first_name ?? user?.nombre ?? "Invitado");
  const role = user?.role ?? "Usuario";
  const statusMessage = user?.statusMessage || "";
  const { pathname } = useLocation();
  const { pendientes, disponible } = useBandejaPendientes(pathname);
  const aviso = textoAvisoBandeja(pendientes);

  return (
    <Flex
      ml={{ base: 0, md: 56 }}
      px={{ base: 4, md: 4 }}
      height="20"
      alignItems="center"
      bg={useColorModeValue("white", "gray.900")}
      borderBottomWidth="1px"
      borderBottomColor={useColorModeValue("gray.200", "gray.700")}
      justifyContent={{ base: "space-between", md: "flex-end" }}
      {...rest}
    >
      <IconButton display={{ base: "flex", md: "none" }} onClick={onOpen} variant="outline" aria-label="open menu" icon={<FiMenu />} />

      <Text display={{ base: "flex", md: "none" }} fontSize="2xl" fontFamily="monospace" fontWeight="bold">
        Costify
      </Text>

      <HStack spacing={{ base: "0", md: "2" }}>
        {disponible && (
          <Box position="relative" mr={2}>
            <IconButton
              as={Link}
              to="/bot/conversaciones"
              icon={<FiBell />}
              aria-label={aviso ? `Bandeja del bot: ${aviso} esperando a una persona` : "Bandeja del bot"}
              title={aviso ? `${aviso} conversación(es) esperando a una persona` : "Bandeja del bot"}
            />
            {aviso && (
              <Badge
                colorScheme="red"
                variant="solid"
                borderRadius="full"
                position="absolute"
                top="-6px"
                right="-6px"
                minW="20px"
                textAlign="center"
                pointerEvents="none"
              >
                {aviso}
              </Badge>
            )}
          </Box>
        )}
        <Button onClick={toggleColorMode} mr={6}>
          {colorMode === "light" ? <MoonIcon /> : <SunIcon />}
        </Button>
        <Flex alignItems={"center"}>
          <Menu>
            <MenuButton py={2} transition="all 0.3s" borderRadius="md" _focusVisible={{ boxShadow: "outline" }}>
              <HStack>
                <Avatar size={"sm"} name={displayName} src={user?.avatar || undefined} />
                <VStack display={{ base: "none", md: "flex" }} alignItems="flex-start" spacing="1px" ml="2">
                  <Text fontSize="sm">{displayName}</Text>
                  <Text fontSize="xs" color="gray.600" textTransform="capitalize">
                    {role}
                  </Text>
                </VStack>
                <Box display={{ base: "none", md: "flex" }}>
                  <FiChevronDown />
                </Box>
              </HStack>
            </MenuButton>
            <MenuList bg={useColorModeValue("white", "gray.900")} borderColor={useColorModeValue("gray.200", "gray.700")}>
              <MenuItem as={Link} to="/perfil">
                Perfil
              </MenuItem>
              <MenuItem as={Link} to="/configuracion">
                Configuración
              </MenuItem>
              <MenuDivider />
              <MenuItem onClick={onLogout}>Salir</MenuItem>
            </MenuList>
          </Menu>
        </Flex>
      </HStack>
    </Flex>
  );
};