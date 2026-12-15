import type { Article } from '@/types';

type EditorialImage = { src: string; alt: string; caption: string };
type EditorialSection = { heading: string; paragraphs: string[]; image?: EditorialImage };
export type EditorialStory = { lead: string; sections: EditorialSection[]; takeaway: string };

const sampleStories: Record<string, { original: string; story: EditorialStory }> = {
  '1': {
    original: 'Thiết kế số đang chuyển dịch về những hệ thống linh hoạt, dễ mở rộng và giàu tính biểu đạt. Trong bài viết này, chúng ta cùng nhìn lại các xu hướng nổi bật và cách áp dụng chúng vào quy trình thực tế.',
    story: {
      lead: 'Một giao diện đẹp có thể thu hút ánh nhìn trong vài giây. Để người dùng ở lại, nó còn phải giúp họ tìm được điều cần làm mà không phải đoán. Nhìn lại thiết kế UI/UX năm 2024, sự thay đổi đáng chú ý nằm ở cách các đội ngũ cân bằng cá tính thị giác với tính rõ ràng trong từng thao tác.',
      sections: [
        {
          heading: 'Cá nhân hóa bắt đầu từ ngữ cảnh',
          paragraphs: [
            'Một trang chủ không nhất thiết phải giống nhau với mọi người. Người mới cần lời giới thiệu và đường dẫn dễ hiểu; người quay lại thường muốn tiếp tục công việc dở dang. Thay vì chất thêm nhiều khối nội dung, người thiết kế có thể ưu tiên thông tin theo hành trình: tìm hiểu, so sánh rồi quyết định.',
            'Tại DesignVault, điều đó có thể được thể hiện bằng ô tìm kiếm nổi bật cho người biết mình muốn gì và danh mục rõ ràng cho người còn đang khám phá. Hai lối vào cùng dẫn tới kho tài nguyên, nhưng phục vụ hai nhu cầu khác nhau.'
          ],
          image: { src: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1200&q=85', alt: 'Bàn làm việc với các bản thiết kế giao diện', caption: 'Giao diện tốt giúp người dùng nhận ra bước tiếp theo ngay từ màn hình đầu.' }
        },
        {
          heading: 'Chuyển động phải có lý do',
          paragraphs: [
            'Hiệu ứng nhỏ có thể báo rằng một mục đã được chọn, một bộ lọc đang hoạt động hoặc một thao tác đã hoàn tất. Khi mọi thành phần đều chuyển động, tín hiệu quan trọng lại bị chìm. Vì vậy, chuyển động cần ngắn, nhất quán và có phương án giảm hiệu ứng cho người nhạy cảm với animation.',
            'Một carousel sản phẩm là ví dụ dễ thấy: tự chuyển giúp giới thiệu nhiều tài nguyên, nhưng người xem vẫn cần nút tạm dừng hoặc điều khiển. Trạng thái bộ lọc cũng nên phản hồi ngay, thay vì để người dùng tự đoán trang đã nhận thao tác.'
          ]
        },
        {
          heading: 'Khả năng đọc là một phần của thẩm mỹ',
          paragraphs: [
            'Chữ lớn không tự động dễ đọc. Dòng quá dài, màu chữ thiếu tương phản hoặc font hiển thị sai dấu tiếng Việt đều làm trải nghiệm kém đi. Một hệ thống chữ có tiêu đề, phần dẫn và nội dung rõ thứ bậc sẽ dẫn mắt người đọc tự nhiên hơn.',
            'Trên điện thoại, nhịp đọc càng quan trọng. Khoảng cách giữa các đoạn, kích thước nút và vị trí thanh điều hướng cần được xem lại ở kích thước thật. Bản thiết kế trên màn hình rộng không thể tự chứng minh nó thuận tiện ở màn hình nhỏ.'
          ],
          image: { src: 'https://images.unsplash.com/photo-1545235617-9465d2a55698?w=1200&q=85', alt: 'Nhóm thiết kế trao đổi về bố cục và nội dung', caption: 'Kiểm tra trên thiết bị thật giúp phát hiện những khoảng cách và cỡ chữ khó thấy trên bản vẽ.' }
        },
        {
          heading: 'Từ xu hướng đến quyết định thiết kế',
          paragraphs: [
            'Không phải trào lưu nào cũng cần xuất hiện trong một sản phẩm. Trước khi thêm một hiệu ứng hoặc một bố cục mới, nhóm nên hỏi: nó giúp người dùng hoàn thành việc gì, và làm sao biết câu trả lời là đúng? Một thử nghiệm đơn giản với vài nhiệm vụ cụ thể thường hữu ích hơn việc chạy theo nhiều mẫu giao diện cùng lúc.'
          ]
        }
      ],
      takeaway: 'Thiết kế UI/UX tốt không dừng ở việc gây ấn tượng. Nó làm cho hành trình tìm, hiểu và chọn tài nguyên trở nên rõ ràng hơn.'
    }
  },
  '2': {
    original: '3D giúp các sản phẩm số tạo ra chiều sâu và cảm giác khám phá. Từ hero tương tác đến các chi tiết nhỏ trong UI, tài nguyên 3D phù hợp có thể nâng cao trải nghiệm mà không làm chậm sản phẩm.',
    story: {
      lead: 'Một vật thể có chiều sâu khiến sản phẩm số bớt phẳng và dễ gợi cảm xúc hơn. Nhưng 3D trên web chỉ thực sự có giá trị khi nó giúp giải thích sản phẩm, làm rõ thao tác hoặc kể một câu chuyện mà ảnh tĩnh khó thể hiện.',
      sections: [
        {
          heading: 'Bắt đầu bằng vai trò của hình ảnh',
          paragraphs: [
            'Trong trang giới thiệu, một mô hình 3D có thể cho người xem quan sát sản phẩm từ nhiều phía. Trong kho tài nguyên, ảnh dựng có thể cho thấy mockup sẽ trông ra sao khi áp dụng vào bối cảnh thực. Ở cả hai trường hợp, người dùng cần nhìn được nội dung chính trước khi gặp hiệu ứng.',
            'Điều nên tránh là đặt một vật thể chuyển động ngay giữa luồng đọc mà không có thông tin đi kèm. Khi hình ảnh chỉ chiếm sự chú ý, nó làm nhiệm vụ tìm hiểu sản phẩm chậm hơn.'
          ],
          image: { src: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&q=85', alt: 'Hình khối trừu tượng có chiều sâu và ánh sáng mềm', caption: 'Ánh sáng, vật liệu và góc nhìn tạo nên cảm giác không gian của hình 3D.' }
        },
        {
          heading: 'Hiệu năng quyết định trải nghiệm',
          paragraphs: [
            'Một cảnh 3D quá nặng có thể làm trang mở chậm, khiến nút bấm phản hồi trễ trên điện thoại. Nhóm nên chọn một điểm nhấn chính, tối giản số chi tiết không cần thiết và chuẩn bị ảnh thay thế cho thiết bị yếu hoặc khi nội dung 3D chưa tải xong.',
            'Hình xem trước cần có kích thước phù hợp và giữ nguyên chỗ trong bố cục để trang không nhảy khi tải. Nếu người xem đang dùng mạng chậm, họ vẫn phải đọc được tên, giá, định dạng và nút hành động của sản phẩm.'
          ]
        },
        {
          heading: 'Tương tác vừa đủ để người xem kiểm soát',
          paragraphs: [
            'Cho phép xoay hoặc phóng to một vật thể có ý nghĩa khi người xem cần kiểm tra chi tiết. Chuyển động tự phát nên có giới hạn và tôn trọng tùy chọn giảm chuyển động của hệ điều hành. Những nút điều khiển phải hoạt động bằng bàn phím và có tên rõ với công cụ hỗ trợ đọc màn hình.',
            'Một cách làm thực tế là bắt đầu từ ảnh tĩnh có chất lượng, sau đó thêm lớp tương tác ở nơi nó giúp trả lời câu hỏi cụ thể. Cách này giữ cho trải nghiệm nền tảng ổn định trước khi mở rộng.'
          ],
          image: { src: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&q=85', alt: 'Không gian làm việc số với ánh sáng và màn hình', caption: 'Điểm nhấn thị giác cần đi cùng khả năng sử dụng trên thiết bị thật.' }
        },
        {
          heading: 'Khi nào nên dùng 3D?',
          paragraphs: [
            'Nếu chiều sâu giúp nhìn rõ chất liệu, cấu trúc hoặc tỉ lệ, 3D là một công cụ đáng cân nhắc. Nếu cùng thông tin có thể diễn đạt bằng một ảnh rõ ràng và tải nhanh hơn, ảnh tĩnh có thể là lựa chọn tốt. Quyết định nên đến từ việc thử với người dùng, không từ việc hiệu ứng đang thịnh hành.'
          ]
        }
      ],
      takeaway: '3D hiệu quả nhất khi người xem hiểu sản phẩm rõ hơn mà vẫn giữ quyền kiểm soát tốc độ và cách tương tác.'
    }
  },
  '3': {
    original: 'Một design system tốt không chỉ là thư viện component. Đó là ngôn ngữ chung giúp đội ngũ đưa ra quyết định nhanh hơn, nhất quán hơn và tự tin hơn.',
    story: {
      lead: 'Khi một website lớn dần, các nút bấm, biểu mẫu và thông báo dễ trở nên khác nhau giữa các trang. Design system giải quyết vấn đề này bằng một bộ quy tắc chung: người thiết kế và người lập trình cùng hiểu một thành phần phải trông ra sao và hoạt động thế nào.',
      sections: [
        {
          heading: 'Bắt đầu từ vấn đề lặp lại',
          paragraphs: [
            'Nếu mỗi trang tự quyết định màu nút, khoảng cách và cách báo lỗi, người dùng phải học lại giao diện nhiều lần. Nhóm nên liệt kê những thành phần xuất hiện thường xuyên như header, thẻ sản phẩm, bộ lọc, nút chính và biểu mẫu. Từ đó chọn một mẫu thống nhất cho từng loại.',
            'Quy tắc không chỉ mô tả màu sắc. Nó còn ghi nút có trạng thái nào khi đang tải, khi bị vô hiệu hóa và khi thao tác thất bại. Nhờ vậy, một thay đổi có thể được áp dụng nhất quán trên nhiều trang.'
          ],
          image: { src: 'https://images.unsplash.com/photo-1545235617-9465d2a55698?w=1200&q=85', alt: 'Nhóm làm việc cùng xem bản thiết kế trên màn hình', caption: 'Một ngôn ngữ chung giúp các thành viên đánh giá giao diện bằng cùng tiêu chí.' }
        },
        {
          heading: 'Từ quy tắc đến thành phần',
          paragraphs: [
            'Bước tiếp theo là gom những quyết định cơ bản thành bộ màu, kiểu chữ, khoảng cách và trạng thái. Thành phần được tạo từ các quy tắc đó, nhưng vẫn phải có đủ linh hoạt để dùng trong ngữ cảnh khác nhau. Một thẻ sản phẩm trong trang chủ và trang tìm kiếm có thể khác kích thước, còn thông tin giá và hành động chính vẫn nên dễ nhận ra.',
            'Ở DesignVault, cùng một vai trò tài khoản có thể đi từ trang cá nhân tới Seller Studio hoặc khu quản trị. Sự nhất quán trong nút, badge trạng thái và cách hiển thị lỗi giúp những bước chuyển này ít gây bỡ ngỡ hơn.'
          ]
        },
        {
          heading: 'Tài liệu hóa để hệ thống sống lâu',
          paragraphs: [
            'Một thư viện thành phần chỉ hữu ích khi người khác biết dùng nó. Tài liệu ngắn nên nói khi nào dùng, khi nào không dùng, nội dung mẫu và trạng thái quan trọng. Ảnh chụp một màn hình đẹp không thể thay thế hướng dẫn cho trường hợp dữ liệu rỗng hoặc lỗi mạng.',
            'Nhóm cũng cần có cách góp ý: nếu một quy tắc gây khó đọc trên điện thoại hoặc không phù hợp tiếng Việt, hãy cập nhật quy tắc và kiểm tra lại các trang dùng nó. Design system vì thế là một công việc duy trì, không phải một file hoàn thành một lần.'
          ],
          image: { src: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=85', alt: 'Màn hình dữ liệu với nhiều thành phần giao diện nhất quán', caption: 'Quy tắc chung chỉ có ý nghĩa khi được áp dụng và kiểm tra trên toàn bộ sản phẩm.' }
        },
        {
          heading: 'Bắt đầu nhỏ, đo kết quả thật',
          paragraphs: [
            'Không cần xây một bộ thư viện đồ sộ ngay từ đầu. Hãy chọn vài thành phần được dùng nhiều nhất, sửa những điểm không thống nhất rõ ràng và để người dùng thử các luồng chính. Khi số lần phải giải thích giao diện giảm và việc sửa một thành phần ít gây lỗi lan rộng hơn, hệ thống đang đi đúng hướng.'
          ]
        }
      ],
      takeaway: 'Design system là cách cả nhóm giữ một lời hứa với người dùng: hành động giống nhau sẽ được thể hiện và phản hồi giống nhau.'
    }
  },
  '4': {
    original: 'Typography là một trong những tín hiệu đầu tiên người dùng cảm nhận về thương hiệu. Bài viết phân tích cách chọn kiểu chữ, nhịp điệu và độ tương phản để tạo ra nhận diện bền vững.',
    story: {
      lead: 'Chữ không chỉ chuyển tải nội dung. Hình dáng, nhịp điệu và khoảng trắng quanh chữ cùng góp phần tạo giọng nói cho thương hiệu. Một lựa chọn font tốt phải giữ được cá tính đó mà vẫn đọc thoải mái trên màn hình nhỏ.',
      sections: [
        {
          heading: 'Chọn chữ từ tính cách thương hiệu',
          paragraphs: [
            'Trước khi mở thư viện font, hãy viết vài từ mô tả thương hiệu: trang trọng hay gần gũi, giàu chi tiết hay tối giản. Một font serif có thể mang cảm giác biên tập, trong khi sans-serif thường gọn và rõ ở những phần điều khiển. Sự kết hợp có chủ đích giúp tạo khác biệt mà không cần dùng quá nhiều kiểu chữ.',
            'Với DesignVault, tiêu đề lớn có thể mang chất editorial, còn giá, biểu mẫu và nhãn trạng thái cần đọc nhanh. Việc chia vai trò cho font giúp vẻ ngoài không cản trở thao tác.'
          ],
          image: { src: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=1200&q=85', alt: 'Những trang sách với nhịp điệu chữ và khoảng trắng', caption: 'Khoảng trắng là một phần của thiết kế chữ, không phải chỗ trống cần lấp.' }
        },
        {
          heading: 'Thứ bậc quan trọng hơn kích thước',
          paragraphs: [
            'Người đọc thường lướt trước khi đọc kỹ. Tiêu đề, lời dẫn, đề mục và phần thân cần có sự phân biệt vừa đủ để họ tìm được ý chính. Dòng chữ quá dài khiến mắt khó quay về đầu dòng tiếp theo; khoảng cách đoạn quá chật làm các ý dính vào nhau.',
            'Một hệ thống chữ tốt có ít cấp bậc nhưng dùng nhất quán. Trên điện thoại, cần giảm kích thước tiêu đề, giữ chiều cao dòng thoải mái và kiểm tra những từ dài hoặc tên sản phẩm có thể xuống dòng bất ngờ.'
          ]
        },
        {
          heading: 'Dấu tiếng Việt cần được thử trên giao diện thật',
          paragraphs: [
            'Một font đẹp ở bản mẫu tiếng Anh có thể hiển thị dấu tiếng Việt thiếu cân đối. Các chữ như “ữ”, “ệ” hay “ồ” cần đủ khoảng thở phía trên; chữ đậm quá mức có thể làm dấu nhập vào thân chữ. Vì vậy, nên thử bằng tiêu đề thật trên cả máy tính lẫn điện thoại thay vì chỉ xem bảng ký tự.',
            'Độ tương phản cũng quan trọng. Chữ xám nhạt trên nền tối có thể trông tinh tế nhưng khó đọc khi ở ngoài trời. Hãy kiểm tra phần mô tả, chú thích ảnh và thông báo lỗi, không chỉ tiêu đề chính.'
          ],
          image: { src: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=1200&q=85', alt: 'Trang giấy và chữ in được sắp xếp thành bố cục đọc', caption: 'Kiểm tra bằng nội dung tiếng Việt thật để thấy lỗi dấu, khoảng cách và ngắt dòng.' }
        },
        {
          heading: 'Giữ bản sắc, giữ sự rõ ràng',
          paragraphs: [
            'Typography thành công khi người dùng nhớ cảm giác về thương hiệu nhưng không phải cố gắng đọc. Sau khi chọn bộ chữ, nhóm nên thử các nhiệm vụ cụ thể: tìm giá, đọc giấy phép, điền biểu mẫu và nhận biết trạng thái đơn. Nếu một kiểu chữ làm chậm những việc này, đó là lúc cần điều chỉnh.'
          ]
        }
      ],
      takeaway: 'Chữ có cá tính sẽ phát huy giá trị khi mọi dấu, mọi dòng và mọi nút bấm đều dễ đọc.'
    }
  }
};

export function getEditorialStory(article: Article): EditorialStory | null {
  const sample = sampleStories[article.id];
  return sample && article.content?.trim() === sample.original ? sample.story : null;
}
