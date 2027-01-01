import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect } from "react";
import { SiteHead } from "./brand";

export function NotFound() {
  useEffect(() => {
    document.title = "Page not found: koh";
  }, []);
  return (
    <VStack>
      <SiteHead />
      <VStack as="main" gap={4} align="center" padding={8}>
        <img className="stage" src="/s/spark.svg?seed=lost" alt="" />
        <Heading level={1} type="display-1" justify="center">
          No face at this address.
        </Heading>
        <Text type="large" color="secondary" justify="center" display="block">
          The page you asked for is not here.
        </Text>
        <HStack gap={2}>
          <Button label="Go home" href="/" variant="primary" />
          <Button label="Open the editor" href="/create" />
        </HStack>
      </VStack>
    </VStack>
  );
}
