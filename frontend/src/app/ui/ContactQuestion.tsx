import { ContactFields } from '../../features/contact/ui/ContactFields';
import { d } from '../../features/estimate/model/draft';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { requestsForm } from '../../features/consultation/ui/AdditionalRequests';
import { go } from '../../features/navigation/ui/QuestionControls';
function contact() {
  return (
    <>
      <h1>어디로 연락드릴까요?</h1>
      <ContactFields data={d} />
      {requestsForm(d)}
      <div className="err" role="alert" />
      {go(questionFlow.edit ? '수정 저장하기' : '견적 미리 보기')}
    </>
  );
}
export { contact };
