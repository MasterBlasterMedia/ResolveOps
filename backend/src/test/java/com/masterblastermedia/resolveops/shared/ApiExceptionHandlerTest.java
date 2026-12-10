package com.masterblastermedia.resolveops.shared;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.stream.Stream;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.web.bind.annotation.*;

class ApiExceptionHandlerTest {
  static Stream<RuntimeException> outages() {
    return Stream.of(
        new CannotCreateTransactionException("private connection details"),
        new DataAccessResourceFailureException("private connection details"),
        new QueryTimeoutException("private query details"));
  }

  @ParameterizedTest
  @MethodSource("outages")
  void infrastructureFailuresReturnSanitizedRetryableProblem(RuntimeException failure)
      throws Exception {
    var mvc =
        MockMvcBuilders.standaloneSetup(new FailingController(failure))
            .setControllerAdvice(new ApiExceptionHandler())
            .build();
    mvc.perform(get("/failure").requestAttr("correlationId", "test-correlation"))
        .andExpect(status().isServiceUnavailable())
        .andExpect(jsonPath("$.status").value(503))
        .andExpect(jsonPath("$.detail").value("Service temporarily unavailable. Please retry."))
        .andExpect(jsonPath("$.correlationId").value("test-correlation"))
        .andExpect(
            content()
                .string(
                    org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("private"))));
  }

  @RestController
  static class FailingController {
    private final RuntimeException failure;

    FailingController(RuntimeException failure) {
      this.failure = failure;
    }

    @GetMapping("/failure")
    String fail() {
      throw failure;
    }
  }
}
