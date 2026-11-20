package ru.campusevents.event;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class EventControllerTests {
    @Autowired
    private MockMvc mockMvc;

    @Test
    void publishedEventsArePublic() throws Exception {
        mockMvc.perform(get("/api/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(greaterThanOrEqualTo(6)))
                .andExpect(jsonPath("$[0].slug").value("ai-campus-hackathon"))
                .andExpect(jsonPath("$[0].category.name").value("Хакатон"))
                .andExpect(jsonPath("$[0].capacity").value(42))
                .andExpect(jsonPath("$[0].confirmedCount").isNumber())
                .andExpect(jsonPath("$[0].pendingCount").isNumber());
    }

    @Test
    void eventCanBeLoadedBySlug() throws Exception {
        mockMvc.perform(get("/api/events/green-tech-challenge"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Green Tech Challenge"))
                .andExpect(jsonPath("$.program.length()").value(3));
    }

    @Test
    void unknownEventReturnsNotFound() throws Exception {
        mockMvc.perform(get("/api/events/not-a-real-event"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("EVENT_NOT_FOUND"));
    }
}
