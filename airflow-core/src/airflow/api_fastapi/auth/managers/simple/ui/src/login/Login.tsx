/*!
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */
import { Alert, CloseButton, Container, Heading, Span, Text, Box, HStack } from "@chakra-ui/react";
import { useState } from "react";
import { useCookies } from "react-cookie";
import { useSearchParams } from "react-router-dom";

import type { LoginResponse } from "openapi/requests/types.gen";
import { ErrorAlert } from "src/alert/ErrorAlert";
import { LoginForm } from "src/login/LoginForm";
import { useCreateToken } from "src/queries/useCreateToken";

// Derive the cookie path from the <base> tag so the _token cookie is scoped
// to the Airflow subpath (e.g. "/team-a/") instead of "/".
const cookiePath = new URL(
  document.querySelector("head>base")?.getAttribute("href") ?? "/",
  globalThis.location.origin,
).pathname;

export type LoginBody = {
  password: string;
  username: string;
};

const isSafeUrl = (targetUrl: string): boolean => {
  try {
    const base = new URL(globalThis.location.origin);
    const target = new URL(targetUrl, base);

    return (target.protocol === "http:" || target.protocol === "https:") && target.origin === base.origin;
  } catch {
    return false;
  }
};

const LOCAL_STORAGE_DISABLE_BANNER_KEY = "disable-sam-banner";

export const Login = () => {
  const [searchParams] = useSearchParams();
  const [, setCookie, removeCookie] = useCookies(["_token"]);
  const [isBannerDisabled, setIsBannerDisabled] = useState(
    localStorage.getItem(LOCAL_STORAGE_DISABLE_BANNER_KEY),
  );

  const onSuccess = (data: LoginResponse) => {
    // Fall back to the Airflow base path (e.g. "/team-a/") so that
    // logins without a "next" parameter (e.g. after logout) redirect
    // to the correct subpath instead of the server root "/".
    const fallback = cookiePath;

    // Redirect to appropriate page with the token
    const next = searchParams.get("next") ?? fallback;

    // Remove any stale _token cookie at root path to prevent duplicate
    // cookies.  When two _token cookies exist (one at "/" and one at the
    // subpath), the server's SimpleCookie parser picks the last one which
    // may be the stale value, causing authentication failures.
    if (cookiePath !== "/") {
      removeCookie("_token", { path: "/" });
    }

    setCookie("_token", data.access_token, {
      path: cookiePath,
      secure: globalThis.location.protocol !== "http:",
    });

    const redirectTarget = isSafeUrl(next) ? next : fallback;

    globalThis.location.replace(redirectTarget);
  };
  const { createToken, error, isPending, setError } = useCreateToken({
    onSuccess,
  });

  const onLogin = (data: LoginBody) => {
    setError(undefined);
    createToken(data);
  };

  return (
    <Box
      _dark={{
        bg: "gray.900",
      }}
      alignItems="center"
      bg="gray.50"
      display="flex"
      justifyContent="center"
      minH="100vh"
      p={4}
    >
      <Container
        _dark={{
          bg: "gray.800",
        }}
        bg="white"
        borderRadius="lg"
        boxShadow="lg"
        maxW="md"
        p={8}
      >
        <HStack gap={3} mb={6}>
          <img alt="Embryo-Zero" src="data:image/png;base64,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" style={{ height: "35px", width: "35px" }} />
          <Heading _dark={{ color: "white" }} color="gray.800" fontWeight="normal" size="xl">
            Sign into Embryo Workflows
          </Heading>
        </HStack>

        {Boolean(error) && (
          <Box mb={4}>
            <ErrorAlert error={error} />
          </Box>
        )}

        <Text _dark={{ color: "gray.300" }} color="gray.600" mb={4}>
          Enter your username and password below:
        </Text>

        <LoginForm isPending={isPending} onLogin={onLogin} />

        {isBannerDisabled === null && (
          <Alert.Root mt={5} status="info">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>Simple auth manager enabled</Alert.Title>
              <Alert.Description>
                The Simple auth manager is intended for development and testing. If you&apos;re using it in
                production, ensure that access is controlled through other means. Please read{" "}
                <Span textDecoration="underline">
                  <a
                    href="https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/auth-manager/simple/index.html"
                    rel="noreferrer noopener"
                    target="_blank"
                  >
                    the documentation
                  </a>
                </Span>{" "}
                to learn more about simple auth manager.
              </Alert.Description>
            </Alert.Content>
            <CloseButton
              insetEnd="-2"
              onClick={() => {
                localStorage.setItem(LOCAL_STORAGE_DISABLE_BANNER_KEY, "1");
                setIsBannerDisabled("1");
              }}
              pos="relative"
              top="-2"
            />
          </Alert.Root>
        )}
      </Container>
    </Box>
  );
};
